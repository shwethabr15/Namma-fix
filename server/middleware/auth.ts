import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { User, IUser, UserRole } from '../models/User.ts';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

interface JwtPayload {
  userId: string;
  role: UserRole;
}

export function signAuthToken(userId: string, role: UserRole): string {
  return jwt.sign({ userId, role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function setAuthCookie(req: Request, res: Response, token: string): void {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isHttps = req.secure || forwardedProto === 'https';
  const maxAgeSeconds = 7 * 24 * 60 * 60;

  if (isHttps) {
    res.append(
      'Set-Cookie',
      `nammafix_token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.append(
      'Set-Cookie',
      `nammafix_token=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; SameSite=Lax`
    );
  }
}

export function clearAuthCookie(req: Request, res: Response): void {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isHttps = req.secure || forwardedProto === 'https';
  if (isHttps) {
    res.append(
      'Set-Cookie',
      'nammafix_token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
    );
  } else {
    res.append('Set-Cookie', 'nammafix_token=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax');
  }
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let token: string | null = null;
    let usedCookie = false;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      token = parseCookie(req.headers.cookie, 'nammafix_token');
      usedCookie = Boolean(token);
    }

    if (!token) {
      res.status(401).json({ message: 'Authentication required. Please sign in.' });
      return;
    }

    if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
      const originMatchesHost =
        origin && host ? new URL(origin).host === String(host).split(',')[0].trim() : false;
      if (!originMatchesHost && !hasCustomHeader) {
        res.status(403).json({ message: 'CSRF validation failed for session request.' });
        return;
      }
    }

    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    const user = await User.findById(decoded.userId).populate('department', 'departmentName code');

    if (!user) {
      res.status(401).json({ message: 'Invalid session. User account not found.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ message: 'Your account has been deactivated. Contact an administrator.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired or invalid token. Please sign in again.' });
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: 'Access denied. You do not have permission to perform this action.',
      });
      return;
    }

    next();
  };
}
