import { Router, type Request, type Response } from 'express';
import { signAuthToken, type UserRole } from './jwt.middleware.js';

interface AuthAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const ACCOUNTS: AuthAccount[] = [
  {
    id: 'ADM-001',
    name: 'Registrar Admin',
    email: process.env.ADMIN_EMAIL ?? 'admin@university.edu',
    password: process.env.ADMIN_PASSWORD ?? 'Admin@2026!',
    role: 'ADMIN',
  },
  {
    id: 'ADV-001',
    name: 'Prof. Komal Gupta',
    email: 'komal.gupta@university.edu',
    password: process.env.ADVISOR_PASSWORD ?? 'Advisor@2026!',
    role: 'ADVISOR',
  },
  {
    id: 'STU-2026-0055',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@university.edu',
    password: 'Student@2026!',
    role: 'STUDENT',
  },
];

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/login', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const account = ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email && a.password === password
    );

    if (!account) {
      res.status(401).json({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
      return;
    }

    const token = signAuthToken({
      sub: account.id,
      role: account.role,
      email: account.email,
    });

    res.status(200).json({
      token,
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
      },
    });
  });

  return router;
}
