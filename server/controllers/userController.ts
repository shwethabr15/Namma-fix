import bcrypt from 'bcryptjs';
import { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { Department } from '../models/Department.ts';
import { User } from '../models/User.ts';
import { createNotification, recordActivity } from '../utils/audit.ts';

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(20).optional().default(''),
  role: z.enum(['citizen', 'official', 'admin']),
  department: z.string().nullable().optional(),
  wardArea: z.string().trim().max(80).optional().default(''),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  role: z.enum(['citizen', 'official', 'admin']).optional(),
  department: z.string().nullable().optional(),
  wardArea: z.string().trim().max(80).optional(),
  isActive: z.boolean().optional(),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listUsers(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query: Record<string, unknown> = {};

    if (typeof req.query.role === 'string' && ['citizen', 'official', 'admin'].includes(req.query.role)) {
      query.role = req.query.role;
    }

    if (typeof req.query.isActive === 'string' && ['true', 'false'].includes(req.query.isActive)) {
      query.isActive = req.query.isActive === 'true';
    }

    if (typeof req.query.department === 'string' && mongoose.isValidObjectId(req.query.department)) {
      query.department = new mongoose.Types.ObjectId(req.query.department);
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const safeSearch = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      query.$or = [{ name: safeSearch }, { email: safeSearch }, { wardArea: safeSearch }];
    }

    const users = await User.find(query)
      .populate('department', 'departmentName code')
      .sort({ createdAt: -1 });

    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
}

export async function createUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid user data.',
      });
      return;
    }

    const { name, email, password, phone, role, department, wardArea } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ message: 'A user with this email already exists.' });
      return;
    }

    let departmentId: mongoose.Types.ObjectId | null = null;
    if (role === 'official') {
      if (!department || !mongoose.isValidObjectId(department)) {
        res.status(400).json({ message: 'A valid department is required for official accounts.' });
        return;
      }
      const dept = await Department.findById(department);
      if (!dept) {
        res.status(404).json({ message: 'Selected department was not found.' });
        return;
      }
      departmentId = dept._id;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name,
      email,
      passwordHash,
      phone,
      role,
      department: departmentId,
      wardArea,
      isActive: true,
    });

    if (departmentId) {
      await Department.findByIdAndUpdate(departmentId, {
        $addToSet: { officials: created._id },
      });
    }

    await createNotification({
      userId: created._id,
      title: 'NammaFix Account Provisioned',
      message: `Your ${role} account has been created by system administration.`,
    });

    await recordActivity({
      userId: req.user._id,
      action: 'USER_CREATED',
      details: `Created ${role} account for ${created.name} (${created.email})`,
    });

    const populated = await User.findById(created._id).populate(
      'department',
      'departmentName code'
    );
    res.status(201).json({ user: populated });
  } catch (err) {
    next(err);
  }
}

export async function getUserById(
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
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }

    if (req.user.role !== 'admin' && req.user._id.toString() !== idParam) {
      res.status(403).json({ message: 'Access denied.' });
      return;
    }

    const user = await User.findById(idParam).populate('department', 'departmentName code');
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(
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
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }

    const isSelf = req.user._id.toString() === idParam;
    if (req.user.role !== 'admin' && !isSelf) {
      res.status(403).json({ message: 'Access denied.' });
      return;
    }

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid update data.',
      });
      return;
    }

    const target = await User.findById(idParam);
    if (!target) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const { name, phone, wardArea, role, department, isActive } = parsed.data;

    if (name !== undefined) target.name = name;
    if (phone !== undefined) target.phone = phone;
    if (wardArea !== undefined) target.wardArea = wardArea;

    if (req.user.role === 'admin') {
      const previousDept = target.department ? target.department.toString() : null;

      if (role !== undefined) {
        if (isSelf && role !== 'admin') {
          res.status(400).json({ message: 'Administrators cannot demote their own active role.' });
          return;
        }
        target.role = role;
        if (role !== 'official') {
          target.department = null;
        }
      }

      if (department !== undefined) {
        if (department === null || department === '') {
          target.department = null;
        } else if (mongoose.isValidObjectId(department)) {
          const dept = await Department.findById(department);
          if (!dept) {
            res.status(404).json({ message: 'Department not found.' });
            return;
          }
          target.department = dept._id;
        } else {
          res.status(400).json({ message: 'Invalid department identifier.' });
          return;
        }
      }

      if (isActive !== undefined) {
        if (isSelf && !isActive) {
          res.status(400).json({ message: 'Administrators cannot deactivate their own account.' });
          return;
        }
        target.isActive = isActive;
      }

      const nextDept = target.department ? target.department.toString() : null;
      if (previousDept && previousDept !== nextDept) {
        await Department.findByIdAndUpdate(previousDept, {
          $pull: { officials: target._id },
        });
      }
      if (nextDept && target.role === 'official') {
        await Department.findByIdAndUpdate(nextDept, {
          $addToSet: { officials: target._id },
        });
      }
    }

    await target.save();

    await recordActivity({
      userId: req.user._id,
      action: 'USER_UPDATED',
      details: `Updated user account ${target.email} (role: ${target.role}, active: ${target.isActive})`,
    });

    const populated = await User.findById(target._id).populate(
      'department',
      'departmentName code'
    );
    res.status(200).json({ user: populated });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(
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
      res.status(400).json({ message: 'Invalid user ID.' });
      return;
    }

    if (req.user._id.toString() === idParam) {
      res.status(400).json({ message: 'You cannot delete your own active admin account.' });
      return;
    }

    const target = await User.findById(idParam);
    if (!target) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    if (target.department) {
      await Department.findByIdAndUpdate(target.department, {
        $pull: { officials: target._id },
      });
    }

    await User.findByIdAndDelete(idParam);

    await recordActivity({
      userId: req.user._id,
      action: 'USER_DELETED',
      details: `Deleted user ${target.name} (${target.email})`,
    });

    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
