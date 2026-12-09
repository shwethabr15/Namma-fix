import { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { Category } from '../models/Category.ts';
import { Complaint, ComplaintStatus } from '../models/Complaint.ts';
import { Department } from '../models/Department.ts';
import { User } from '../models/User.ts';
import { createNotification, recordActivity } from '../utils/audit.ts';

const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(3000),
  category: z.string().trim().min(2, 'Please select a category').max(80),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional().default('Medium'),
  location: z.string().trim().min(4, 'Location/address is required').max(250),
  area: z.string().trim().min(2, 'Bangalore area is required').max(80),
});

const updateComplaintSchema = z.object({
  title: z.string().trim().min(5).max(160).optional(),
  description: z.string().trim().min(10).max(3000).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
  location: z.string().trim().min(4).max(250).optional(),
  area: z.string().trim().min(2).max(80).optional(),
});

const assignComplaintSchema = z.object({
  departmentId: z.string().min(1, 'Department is required'),
  officialId: z.string().nullable().optional(),
  remark: z.string().trim().max(1000).optional(),
});

const statusUpdateSchema = z.object({
  status: z.enum(['Acknowledged', 'Assigned', 'In Progress', 'Resolved', 'Rejected']),
  remark: z.string().trim().max(1000).optional().default(''),
  rejectionReason: z.string().trim().max(500).optional().default(''),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateComplaintCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `NMF-${year}-`;
  const latest = await Complaint.findOne({ complaintId: new RegExp(`^${prefix}`) })
    .sort({ complaintId: -1 })
    .select('complaintId')
    .lean();

  let nextNumber = 1;
  if (latest?.complaintId) {
    const parts = latest.complaintId.split('-');
    const parsedNum = Number.parseInt(parts[2] || '0', 10);
    if (!Number.isNaN(parsedNum)) {
      nextNumber = parsedNum + 1;
    }
  }
  return `${prefix}${String(nextNumber).padStart(4, '0')}`;
}

function getDepartmentIdString(dept: unknown): string | null {
  if (!dept) return null;
  if (typeof dept === 'string') return dept;
  if (typeof dept === 'object' && '_id' in (dept as Record<string, unknown>)) {
    return String((dept as { _id: unknown })._id);
  }
  return String(dept);
}

function canAccessComplaint(
  user: NonNullable<AuthenticatedRequest['user']>,
  complaint: {
    citizenId: unknown;
    assignedDepartment?: unknown;
    assignedOfficial?: unknown;
  }
): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'citizen') {
    const citizenId =
      typeof complaint.citizenId === 'object' &&
      complaint.citizenId !== null &&
      '_id' in (complaint.citizenId as Record<string, unknown>)
        ? String((complaint.citizenId as { _id: unknown })._id)
        : String(complaint.citizenId);
    return citizenId === user._id.toString();
  }
  if (user.role === 'official') {
    const userDeptId = getDepartmentIdString(user.department);
    const complaintDeptId = getDepartmentIdString(complaint.assignedDepartment);
    const officialId =
      typeof complaint.assignedOfficial === 'object' &&
      complaint.assignedOfficial !== null &&
      '_id' in (complaint.assignedOfficial as Record<string, unknown>)
        ? String((complaint.assignedOfficial as { _id: unknown })._id)
        : complaint.assignedOfficial
          ? String(complaint.assignedOfficial)
          : null;

    return (
      officialId === user._id.toString() ||
      Boolean(userDeptId && complaintDeptId && userDeptId === complaintDeptId)
    );
  }
  return false;
}

export async function createComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const parsed = createComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid complaint submission.',
        errors: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { title, description, category, priority, location, area } = parsed.data;
    const files = (req.files as Express.Multer.File[] | undefined) || [];
    const imagePaths = files.map((file) => `/uploads/${file.filename}`);

    const categoryDoc = await Category.findOne({ name: category });
    const slaHours = categoryDoc?.slaHours || 72;
    const dueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    let defaultDepartmentId: mongoose.Types.ObjectId | null =
      categoryDoc?.defaultDepartment || null;
    if (!defaultDepartmentId) {
      const matchedDept = await Department.findOne({ categories: category, isActive: true });
      if (matchedDept) {
        defaultDepartmentId = matchedDept._id;
      }
    }

    const complaintId = await generateComplaintCode();

    const complaint = await Complaint.create({
      complaintId,
      citizenId: req.user._id,
      title,
      description,
      category,
      priority,
      location,
      area,
      images: imagePaths,
      assignedDepartment: defaultDepartmentId,
      status: 'Submitted',
      dueAt,
      remarks: [
        {
          text: `Complaint registered for ${area}. Routed for review.`,
          status: 'Submitted',
          updatedBy: req.user._id,
          updatedByName: req.user.name,
          updatedByRole: req.user.role,
          createdAt: new Date(),
        },
      ],
    });

    await createNotification({
      userId: req.user._id,
      title: `Complaint ${complaintId} Submitted`,
      message: `Your grievance "${title}" in ${area} has been recorded and queued for municipal verification.`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title: `New ${priority} Priority Grievance`,
          message: `${complaintId}: ${title} reported in ${area} (${category}).`,
          complaintId: complaint._id,
          complaintCode: complaint.complaintId,
        })
      )
    );

    await recordActivity({
      userId: req.user._id,
      action: 'COMPLAINT_SUBMITTED',
      details: `Submitted ${complaintId} (${category} - ${area})`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name email phone wardArea')
      .populate('assignedDepartment', 'departmentName code')
      .populate('assignedOfficial', 'name email phone');

    res.status(201).json({ complaint: populated });
  } catch (err) {
    next(err);
  }
}

export async function listComplaints(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const query: Record<string, unknown> = {};

    // Role-based scope enforcement
    if (req.user.role === 'citizen') {
      query.citizenId = req.user._id;
    } else if (req.user.role === 'official') {
      const deptId = getDepartmentIdString(req.user.department);
      if (deptId && mongoose.isValidObjectId(deptId)) {
        query.$or = [
          { assignedOfficial: req.user._id },
          { assignedDepartment: new mongoose.Types.ObjectId(deptId) },
        ];
      } else {
        query.assignedOfficial = req.user._id;
      }
    } else if (req.user.role === 'admin') {
      if (
        typeof req.query.department === 'string' &&
        mongoose.isValidObjectId(req.query.department)
      ) {
        query.assignedDepartment = new mongoose.Types.ObjectId(req.query.department);
      }
      if (typeof req.query.official === 'string' && mongoose.isValidObjectId(req.query.official)) {
        query.assignedOfficial = new mongoose.Types.ObjectId(req.query.official);
      }
    }

    if (typeof req.query.status === 'string' && req.query.status && req.query.status !== 'All') {
      query.status = req.query.status;
    }
    if (
      typeof req.query.category === 'string' &&
      req.query.category &&
      req.query.category !== 'All'
    ) {
      query.category = req.query.category;
    }
    if (typeof req.query.area === 'string' && req.query.area && req.query.area !== 'All') {
      query.area = req.query.area;
    }
    if (
      typeof req.query.priority === 'string' &&
      req.query.priority &&
      req.query.priority !== 'All'
    ) {
      query.priority = req.query.priority;
    }

    if (req.query.overdue === 'true') {
      query.dueAt = { $lt: new Date() };
      query.status = { $nin: ['Resolved', 'Rejected'] };
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const safe = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      const searchConditions = [
        { complaintId: safe },
        { title: safe },
        { location: safe },
        { area: safe },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchConditions }];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
    const skip = (page - 1) * limit;

    const [complaints, total] = await Promise.all([
      Complaint.find(query)
        .populate('citizenId', 'name email phone wardArea')
        .populate('assignedDepartment', 'departmentName code')
        .populate('assignedOfficial', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Complaint.countDocuments(query),
    ]);

    res.status(200).json({
      complaints,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getComplaintById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const idParam = String(req.params.id);
    const filter = mongoose.isValidObjectId(idParam)
      ? { _id: idParam }
      : { complaintId: idParam.toUpperCase() };

    const complaint = await Complaint.findOne(filter)
      .populate('citizenId', 'name email phone wardArea')
      .populate('assignedDepartment', 'departmentName code')
      .populate('assignedOfficial', 'name email phone');

    if (!complaint) {
      res.status(404).json({ message: 'Complaint record not found.' });
      return;
    }

    if (!canAccessComplaint(req.user, complaint)) {
      res.status(403).json({
        message: 'Access denied. You are not authorized to view this complaint.',
      });
      return;
    }

    res.status(200).json({ complaint });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const idParam = String(req.params.id);
    const filter = mongoose.isValidObjectId(idParam)
      ? { _id: idParam }
      : { complaintId: idParam.toUpperCase() };

    const complaint = await Complaint.findOne(filter);
    if (!complaint) {
      res.status(404).json({ message: 'Complaint record not found.' });
      return;
    }

    if (req.user.role === 'citizen') {
      if (complaint.citizenId.toString() !== req.user._id.toString()) {
        res.status(403).json({ message: 'You can only edit your own complaints.' });
        return;
      }
      if (complaint.status !== 'Submitted') {
        res.status(400).json({
          message: 'Complaints can only be edited while in Submitted status.',
        });
        return;
      }
    } else if (req.user.role !== 'admin') {
      res.status(403).json({ message: 'Officials should update status via the status action.' });
      return;
    }

    const parsed = updateComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid complaint update.',
      });
      return;
    }

    Object.assign(complaint, parsed.data);
    await complaint.save();

    await recordActivity({
      userId: req.user._id,
      action: 'COMPLAINT_UPDATED',
      details: `Updated complaint details for ${complaint.complaintId}`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name email phone wardArea')
      .populate('assignedDepartment', 'departmentName code')
      .populate('assignedOfficial', 'name email phone');

    res.status(200).json({ complaint: populated });
  } catch (err) {
    next(err);
  }
}

export async function deleteComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const idParam = String(req.params.id);
    const filter = mongoose.isValidObjectId(idParam)
      ? { _id: idParam }
      : { complaintId: idParam.toUpperCase() };

    const complaint = await Complaint.findOne(filter);
    if (!complaint) {
      res.status(404).json({ message: 'Complaint record not found.' });
      return;
    }

    if (req.user.role === 'citizen') {
      if (complaint.citizenId.toString() !== req.user._id.toString()) {
        res.status(403).json({ message: 'Access denied.' });
        return;
      }
      if (complaint.status !== 'Submitted') {
        res.status(400).json({
          message: 'Only newly submitted complaints can be withdrawn by citizens.',
        });
        return;
      }
    } else if (req.user.role !== 'admin') {
      res.status(403).json({ message: 'Access denied.' });
      return;
    }

    await Complaint.findByIdAndDelete(complaint._id);

    await recordActivity({
      userId: req.user._id,
      action: 'COMPLAINT_DELETED',
      details: `Removed complaint ${complaint.complaintId}`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    res.status(200).json({ message: 'Complaint deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function assignComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const idParam = String(req.params.id);
    const filter = mongoose.isValidObjectId(idParam)
      ? { _id: idParam }
      : { complaintId: idParam.toUpperCase() };

    const complaint = await Complaint.findOne(filter);
    if (!complaint) {
      res.status(404).json({ message: 'Complaint record not found.' });
      return;
    }

    const parsed = assignComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid assignment data.',
      });
      return;
    }

    const { departmentId, officialId, remark } = parsed.data;
    if (!mongoose.isValidObjectId(departmentId)) {
      res.status(400).json({ message: 'Invalid department ID.' });
      return;
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      res.status(404).json({ message: 'Department not found.' });
      return;
    }

    let officialDoc: InstanceType<typeof User> | null = null;
    if (officialId) {
      if (!mongoose.isValidObjectId(officialId)) {
        res.status(400).json({ message: 'Invalid official ID.' });
        return;
      }
      officialDoc = await User.findById(officialId);
      if (!officialDoc || officialDoc.role !== 'official' || !officialDoc.isActive) {
        res.status(400).json({ message: 'Selected official is unavailable or inactive.' });
        return;
      }
    }

    complaint.assignedDepartment = department._id;
    complaint.assignedOfficial = officialDoc ? officialDoc._id : null;
    if (complaint.status === 'Submitted' || complaint.status === 'Acknowledged') {
      complaint.status = 'Assigned';
    }

    const remarkText =
      remark?.trim() ||
      (officialDoc
        ? `Assigned to ${department.departmentName} (${officialDoc.name}).`
        : `Assigned to ${department.departmentName}.`);

    complaint.remarks.push({
      text: remarkText,
      status: complaint.status,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      createdAt: new Date(),
    });

    await complaint.save();

    await createNotification({
      userId: complaint.citizenId,
      title: `Complaint ${complaint.complaintId} Assigned`,
      message: `Your complaint has been routed to ${department.departmentName}${officialDoc ? ` and assigned to ${officialDoc.name}` : ''}.`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    if (officialDoc) {
      await createNotification({
        userId: officialDoc._id,
        title: `New Assignment: ${complaint.complaintId}`,
        message: `You have been assigned "${complaint.title}" in ${complaint.area}.`,
        complaintId: complaint._id,
        complaintCode: complaint.complaintId,
      });
    }

    await recordActivity({
      userId: req.user._id,
      action: 'COMPLAINT_ASSIGNED',
      details: `Assigned ${complaint.complaintId} to ${department.departmentName}${officialDoc ? ` (${officialDoc.name})` : ''}`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name email phone wardArea')
      .populate('assignedDepartment', 'departmentName code')
      .populate('assignedOfficial', 'name email phone');

    res.status(200).json({ complaint: populated });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const idParam = String(req.params.id);
    const filter = mongoose.isValidObjectId(idParam)
      ? { _id: idParam }
      : { complaintId: idParam.toUpperCase() };

    const complaint = await Complaint.findOne(filter);
    if (!complaint) {
      res.status(404).json({ message: 'Complaint record not found.' });
      return;
    }

    if (!canAccessComplaint(req.user, complaint)) {
      res.status(403).json({
        message: 'Access denied. Only authorized department officials or admins can update this complaint.',
      });
      return;
    }

    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid status update.',
      });
      return;
    }

    const { status, remark, rejectionReason } = parsed.data;
    if (status === 'Rejected' && !rejectionReason && !remark) {
      res.status(400).json({
        message: 'A clear reason is required when rejecting a complaint.',
      });
      return;
    }

    const files = (req.files as Express.Multer.File[] | undefined) || [];
    const evidencePaths = files.map((file) => `/uploads/${file.filename}`);

    complaint.status = status as ComplaintStatus;
    if (req.user.role === 'official' && !complaint.assignedOfficial) {
      complaint.assignedOfficial = req.user._id;
    }

    if (status === 'Rejected') {
      complaint.rejectionReason = rejectionReason || remark;
    }

    if (status === 'Resolved') {
      complaint.resolvedAt = new Date();
    } else if (complaint.resolvedAt) {
      complaint.resolvedAt = null;
    }

    if (evidencePaths.length > 0) {
      complaint.resolutionEvidence.push(...evidencePaths);
    }

    const remarkText =
      remark ||
      (status === 'Rejected'
        ? `Complaint rejected: ${rejectionReason}`
        : `Status updated to ${status}`);

    complaint.remarks.push({
      text: remarkText,
      status: complaint.status,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      createdAt: new Date(),
    });

    await complaint.save();

    await createNotification({
      userId: complaint.citizenId,
      title: `Complaint ${complaint.complaintId}: ${status}`,
      message: `${remarkText}`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    await recordActivity({
      userId: req.user._id,
      action: 'COMPLAINT_STATUS_UPDATED',
      details: `${complaint.complaintId} marked ${status}: ${remarkText}`,
      complaintId: complaint._id,
      complaintCode: complaint.complaintId,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name email phone wardArea')
      .populate('assignedDepartment', 'departmentName code')
      .populate('assignedOfficial', 'name email phone');

    res.status(200).json({ complaint: populated });
  } catch (err) {
    next(err);
  }
}
