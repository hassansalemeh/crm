import type { NextFunction, Request, Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { AppError } from '../utils/errors';
import { UserRole } from '../models/User';

export interface AuthRequest extends Request {
  authUser?: {
    id: string;
    role: UserRole;
    employeeId?: string;
  };
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new AppError('JWT_SECRET environment variable is missing', 500);
  return secret;
};

export const signToken = (userId: string, role: UserRole, employeeId?: string): string =>
  jwt.sign({ id: userId, role, employeeId }, getJwtSecret(), { expiresIn: '7d' });

export const authenticate = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    next(new AppError('Authentication required', 401));
    return;
  }

  try {
    const token = authHeader.slice('Bearer '.length);
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;

    if (typeof decoded.id !== 'string' || typeof decoded.role !== 'string') {
      throw new AppError('Invalid authentication token', 401);
    }

    req.authUser = {
      id: decoded.id,
      role: decoded.role as UserRole,
      employeeId: typeof decoded.employeeId === 'string' ? decoded.employeeId : undefined,
    };
    next();
  } catch {
    next(new AppError('Invalid authentication token', 401));
  }
};

export const requireAdmin = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  if (req.authUser?.role !== 'ADMIN') {
    next(new AppError('Admin access required', 403));
    return;
  }

  next();
};

/** ADMIN and OWNER see company financials; EMPLOYEE is restricted to the self-service /api/time endpoints. */
export const requireManagement = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  if (req.authUser?.role !== 'ADMIN' && req.authUser?.role !== 'OWNER') {
    next(new AppError('Management access required', 403));
    return;
  }

  next();
};

export const requireEmployeeProfile = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  if (!req.authUser?.employeeId) {
    next(new AppError('No employee profile is linked to this account', 403));
    return;
  }

  next();
};
