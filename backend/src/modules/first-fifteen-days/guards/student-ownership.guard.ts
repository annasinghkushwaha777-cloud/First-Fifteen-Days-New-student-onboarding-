import type { NextFunction, Request, Response } from 'express';
import type { OnboardingRepository } from '../repositories/onboarding.repository.js';

/**
 * Enforces 09_role_permission_matrix_md.md:
 * - Student mutations (PATCH/POST): req.user.sub === req.params.studentId AND role === STUDENT
 * - Student read (GET): Student owns ID; Advisor assigned to student; Admin unrestricted
 */
export function createStudentOwnershipGuard(
  repo: OnboardingRepository,
  mode: 'READ' | 'MUTATE'
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;
    const studentId = String(req.params.studentId);

    if (!user) {
      res.status(401).json({
        status: 401,
        code: 'TOKEN_EXPIRED',
        message: 'Authentication required.',
      });
      return;
    }

    if (mode === 'MUTATE') {
      if (user.role !== 'STUDENT' || user.sub !== studentId) {
        res.status(403).json({
          status: 403,
          code: 'FORBIDDEN',
          message: 'Only the owning student may modify onboarding tasks.',
        });
        return;
      }
      next();
      return;
    }

    // READ mode
    if (user.role === 'ADMIN') {
      next();
      return;
    }

    if (user.role === 'STUDENT' && user.sub === studentId) {
      next();
      return;
    }

    if (user.role === 'ADVISOR') {
      const onboarding = repo.findOnboardingByStudentId(studentId);
      if (onboarding && onboarding.advisorId === user.sub) {
        next();
        return;
      }
    }

    res.status(403).json({
      status: 403,
      code: 'FORBIDDEN',
      message: 'You do not have permission to view this student onboarding record.',
    });
  };
}
