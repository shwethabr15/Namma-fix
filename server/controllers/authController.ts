import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.ts';
import {
  AuthenticatedRequest,
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.ts';
import { User, IUser } from '../models/User.ts';
import { createNotification, recordActivity } from '../utils/audit.ts';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  phone: z.string().trim().max(20).optional().default(''),
  wardArea: z.string().trim().max(80).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  wardArea: z.string().trim().max(80).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

const bootstrapAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(20).optional().default(''),
});

function serializeUser(user: IUser) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    department: user.department || null,
    wardArea: user.wardArea || '',
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid registration input.',
        errors: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const { name, email, password, phone, wardArea } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ message: 'An account with this email address already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      phone,
      wardArea,
      role: 'citizen', // Enforce citizen role on public registration
      isActive: true,
    });

    await createNotification({
      userId: user._id,
      title: 'Welcome to NammaFix Bengaluru',
      message:
        'Your citizen account is active. You can now submit civic grievances and track ward resolution updates.',
    });

    await recordActivity({
      userId: user._id,
      action: 'CITIZEN_REGISTERED',
      details: `${user.name} (${user.email}) registered as a citizen`,
    });

    const token = signAuthToken(user._id.toString(), user.role);
    setAuthCookie(req, res, token);

    res.status(201).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid login credentials.',
      });
      return;
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email })
      .select('+passwordHash')
      .populate('department', 'departmentName code');

    if (!user) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        message: 'This account has been deactivated. Please contact the system administrator.',
      });
      return;
    }

    await recordActivity({
      userId: user._id,
      action: 'USER_LOGIN',
      details: `${user.role.toUpperCase()} signed in (${user.email})`,
    });

    const token = signAuthToken(user._id.toString(), user.role);
    setAuthCookie(req, res, token);

    res.status(200).json({
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  clearAuthCookie(req, res);
  res.status(200).json({ message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const freshToken = signAuthToken(req.user._id.toString(), req.user.role);
  res.status(200).json({
    token: freshToken,
    user: serializeUser(req.user),
  });
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid profile update data.',
      });
      return;
    }

    const { name, phone, wardArea, currentPassword, newPassword } = parsed.data;
    const user = await User.findById(req.user._id)
      .select('+passwordHash')
      .populate('department', 'departmentName code');

    if (!user) {
      res.status(404).json({ message: 'User account not found.' });
      return;
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (wardArea !== undefined) user.wardArea = wardArea;

    if (newPassword) {
      if (!currentPassword) {
        res.status(400).json({ message: 'Current password is required to set a new password.' });
        return;
      }
      const matches = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!matches) {
        res.status(400).json({ message: 'Current password is incorrect.' });
        return;
      }
      user.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await user.save();

    await recordActivity({
      userId: user._id,
      action: 'PROFILE_UPDATED',
      details: `${user.name} updated profile details`,
    });

    res.status(200).json({
      message: 'Profile updated successfully.',
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getBootstrapStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    res.status(200).json({
      hasAdmin: adminCount > 0,
      isDevMode: !env.isProduction,
    });
  } catch (err) {
    next(err);
  }
}

export async function bootstrapAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      res.status(403).json({ message: 'Administrator account is already initialized.' });
      return;
    }

    const parsed = bootstrapAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid administrator setup fields.',
      });
      return;
    }

    const { name, email, password, phone } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await User.create({
      name,
      email,
      passwordHash,
      phone,
      role: 'admin',
      isActive: true,
    });

    await recordActivity({
      userId: admin._id,
      action: 'ADMIN_INITIALIZED',
      details: `Initial administrator account claimed (${admin.email})`,
    });

    const token = signAuthToken(admin._id.toString(), admin.role);
    setAuthCookie(req, res, token);

    res.status(201).json({
      token,
      user: serializeUser(admin),
    });
  } catch (err) {
    next(err);
  }
}
