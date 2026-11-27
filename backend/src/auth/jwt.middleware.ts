import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type UserRole = 'STUDENT' | 'ADVISOR' | 'ADMIN';

export interface AuthenticatedUser {
  sub: string;
  role: UserRole;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const JWT_SECRET =
  process.env.JWT_SECRET ?? 'first-fifteen-days-dev-secret-change-in-prod';

export function signAuthToken(user: AuthenticatedUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '2h' });
}

export function jwtAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      status: 401,
      code: 'TOKEN_EXPIRED',
      message: 'Missing or invalid Authorization header.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  // Allow local frontend demo tokens in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    if (token === 'demo-jwt-token') {
      req.user = {
        sub: 'STU-2026-0055',
        role: 'STUDENT',
        email: 'aarav.sharma@university.edu',
      };
      next();
      return;
    }
    if (token === 'demo-advisor-token') {
      req.user = {
        sub: 'ADV-001',
        role: 'ADVISOR',
        email: 'komal.gupta@university.edu',
      };
      next();
      return;
    }
    if (token === 'demo-admin-token') {
      req.user = {
        sub: 'ADM-001',
        role: 'ADMIN',
        email: 'registrar@university.edu',
      };
      next();
      return;
    }
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      status: 401,
      code: 'TOKEN_EXPIRED',
      message: 'JWT token is invalid or expired.',
    });
  }
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Insufficient role permissions for this resource.',
      });
      return;
    }
    next();
  };
}
