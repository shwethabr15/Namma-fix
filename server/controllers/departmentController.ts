import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { Category } from '../models/Category.ts';
import { Complaint } from '../models/Complaint.ts';
import { Department } from '../models/Department.ts';
import { User } from '../models/User.ts';
import { recordActivity } from '../utils/audit.ts';

const departmentSchema = z.object({
  departmentName: z.string().trim().min(2, 'Department name is required').max(120),
  code: z.string().trim().min(2, 'Department code is required').max(24).toUpperCase(),
  description: z.string().trim().max(500).optional().default(''),
  categories: z.array(z.string().trim()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  description: z.string().trim().max(300).optional().default(''),
  defaultDepartment: z.string().nullable().optional(),
  slaHours: z.number().min(4).max(720).optional().default(72),
  isActive: z.boolean().optional().default(true),
});

export async function listDepartments(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [departments, complaintCounts] = await Promise.all([
      Department.find().populate('officials', 'name email phone isActive').sort({ departmentName: 1 }),
      Complaint.aggregate([
        { $match: { assignedDepartment: { $ne: null } } },
        {
          $group: {
            _id: '$assignedDepartment',
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
            active: {
              $sum: { $cond: [{ $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const countMap = new Map(
      complaintCounts.map((c) => [
        String(c._id),
        { total: c.total, resolved: c.resolved, active: c.active },
      ])
    );

    const enriched = departments.map((dept) => {
      const stats = countMap.get(dept._id.toString()) || { total: 0, resolved: 0, active: 0 };
      return {
        ...dept.toObject(),
        stats,
      };
    });

    res.status(200).json({ departments: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const parsed = departmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid department data.',
      });
      return;
    }

    const dept = await Department.create(parsed.data);

    await recordActivity({
      userId: req.user._id,
      action: 'DEPARTMENT_CREATED',
      details: `Created department ${dept.departmentName} (${dept.code})`,
    });

    res.status(201).json({ department: dept });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(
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
    if (!mongoose.isValidObjectId(idParam)) {
      res.status(400).json({ message: 'Invalid department ID.' });
      return;
    }

    const parsed = departmentSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid department update data.',
      });
      return;
    }

    const dept = await Department.findByIdAndUpdate(idParam, parsed.data, {
      new: true,
      runValidators: true,
    }).populate('officials', 'name email phone isActive');

    if (!dept) {
      res.status(404).json({ message: 'Department not found.' });
      return;
    }

    await recordActivity({
      userId: req.user._id,
      action: 'DEPARTMENT_UPDATED',
      details: `Updated department ${dept.departmentName}`,
    });

    res.status(200).json({ department: dept });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartment(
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
    if (!mongoose.isValidObjectId(idParam)) {
      res.status(400).json({ message: 'Invalid department ID.' });
      return;
    }

    const assignedComplaints = await Complaint.countDocuments({ assignedDepartment: idParam });
    if (assignedComplaints > 0) {
      res.status(400).json({
        message:
          'Cannot delete department while complaints are assigned to it. Deactivate it instead.',
      });
      return;
    }

    const dept = await Department.findByIdAndDelete(idParam);
    if (!dept) {
      res.status(404).json({ message: 'Department not found.' });
      return;
    }

    await User.updateMany({ department: dept._id }, { $set: { department: null } });

    await recordActivity({
      userId: req.user._id,
      action: 'DEPARTMENT_DELETED',
      details: `Deleted department ${dept.departmentName}`,
    });

    res.status(200).json({ message: 'Department deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function listCategories(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await Category.find()
      .populate('defaultDepartment', 'departmentName code')
      .sort({ name: 1 });
    res.status(200).json({ categories });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid category data.',
      });
      return;
    }

    const { name, description, defaultDepartment, slaHours, isActive } = parsed.data;
    const deptId =
      defaultDepartment && mongoose.isValidObjectId(defaultDepartment)
        ? new mongoose.Types.ObjectId(defaultDepartment)
        : null;

    const category = await Category.create({
      name,
      description,
      defaultDepartment: deptId,
      slaHours,
      isActive,
    });

    await recordActivity({
      userId: req.user._id,
      action: 'CATEGORY_CREATED',
      details: `Created civic category "${category.name}"`,
    });

    const populated = await Category.findById(category._id).populate(
      'defaultDepartment',
      'departmentName code'
    );
    res.status(201).json({ category: populated });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(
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
    if (!mongoose.isValidObjectId(idParam)) {
      res.status(400).json({ message: 'Invalid category ID.' });
      return;
    }

    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid category update.',
      });
      return;
    }

    const updatePayload: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.defaultDepartment !== undefined) {
      updatePayload.defaultDepartment =
        parsed.data.defaultDepartment && mongoose.isValidObjectId(parsed.data.defaultDepartment)
          ? new mongoose.Types.ObjectId(parsed.data.defaultDepartment)
          : null;
    }

    const category = await Category.findByIdAndUpdate(idParam, updatePayload, {
      new: true,
      runValidators: true,
    }).populate('defaultDepartment', 'departmentName code');

    if (!category) {
      res.status(404).json({ message: 'Category not found.' });
      return;
    }

    await recordActivity({
      userId: req.user._id,
      action: 'CATEGORY_UPDATED',
      details: `Updated civic category "${category.name}"`,
    });

    res.status(200).json({ category });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(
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
    if (!mongoose.isValidObjectId(idParam)) {
      res.status(400).json({ message: 'Invalid category ID.' });
      return;
    }

    const category = await Category.findByIdAndDelete(idParam);
    if (!category) {
      res.status(404).json({ message: 'Category not found.' });
      return;
    }

    await recordActivity({
      userId: req.user._id,
      action: 'CATEGORY_DELETED',
      details: `Deleted civic category "${category.name}"`,
    });

    res.status(200).json({ message: 'Category deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
