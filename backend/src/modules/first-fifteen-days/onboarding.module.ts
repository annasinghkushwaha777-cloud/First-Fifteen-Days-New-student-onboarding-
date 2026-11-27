import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import multer, { MulterError } from 'multer';
import { jwtAuthMiddleware, requireRoles } from '../../auth/jwt.middleware.js';
import { AdvisorReviewController } from './controllers/advisor-review.controller.js';
import { StudentOnboardingController } from './controllers/student-onboarding.controller.js';
import { createStudentOwnershipGuard } from './guards/student-ownership.guard.js';
import { MAX_FILE_SIZE_BYTES } from './policies/onboarding-rules.engine.js';
import { OnboardingRepository } from './repositories/onboarding.repository.js';
import { DocumentStorageService } from './services/document-storage.service.js';
import { OnboardingCronService } from './services/onboarding-cron.service.js';
import { OnboardingProgressService } from './services/onboarding-progress.service.js';
import { TaskExecutionService } from './services/task-execution.service.js';

export interface FirstFifteenDaysModule {
  router: Router;
  repo: OnboardingRepository;
  progressService: OnboardingProgressService;
  taskService: TaskExecutionService;
  documentService: DocumentStorageService;
  cronService: OnboardingCronService;
}

export function createFirstFifteenDaysModule(): FirstFifteenDaysModule {
  const repo = new OnboardingRepository();
  const progressService = new OnboardingProgressService(repo);
  const taskService = new TaskExecutionService(repo);
  const documentService = new DocumentStorageService(repo);
  const cronService = new OnboardingCronService(repo);

  const studentController = new StudentOnboardingController(
    progressService,
    taskService,
    documentService
  );
  const advisorController = new AdvisorReviewController(
    documentService,
    progressService
  );

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
  });

  const handleMulterUpload = (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            status: 400,
            code: 'FILE_TOO_LARGE',
            message: 'File exceeds maximum allowed size of 5 MB.',
          });
          return;
        }
        res.status(400).json({
          status: 400,
          code: 'VALIDATION_FAILED',
          message: err.message,
        });
        return;
      }
      if (err) {
        res.status(400).json({
          status: 400,
          code: 'VALIDATION_FAILED',
          message: 'File upload failed.',
        });
        return;
      }
      next();
    });
  };

  const router = Router();
  router.use(jwtAuthMiddleware);

  // Student onboarding progress (STUDENT own, ADVISOR assigned, ADMIN all)
  router.get(
    '/students/:studentId/onboarding',
    requireRoles('STUDENT', 'ADVISOR', 'ADMIN'),
    createStudentOwnershipGuard(repo, 'READ'),
    studentController.getProgress
  );

  // Idempotent enrollment initialization (ADMIN / system)
  router.post(
    '/students/:studentId/onboarding/init',
    requireRoles('ADMIN'),
    (req: Request, res: Response) => {
      const { enrollmentDate, advisorId } = req.body ?? {};
      const record = progressService.initializeForStudent(
        String(req.params.studentId),
        enrollmentDate,
        advisorId
      );
      res.status(200).json(record);
    }
  );

  // Complete or update task (STUDENT own only)
  router.patch(
    '/students/:studentId/onboarding/tasks/:taskId',
    requireRoles('STUDENT'),
    createStudentOwnershipGuard(repo, 'MUTATE'),
    studentController.completeTask
  );

  // Upload verification document (STUDENT own only)
  router.post(
    '/students/:studentId/onboarding/tasks/:taskId/document',
    requireRoles('STUDENT'),
    createStudentOwnershipGuard(repo, 'MUTATE'),
    handleMulterUpload,
    studentController.uploadDocument
  );

  // Download / preview uploaded KYC document
  router.get(
    '/students/:studentId/onboarding/documents/:documentId/download',
    requireRoles('STUDENT', 'ADVISOR', 'ADMIN'),
    createStudentOwnershipGuard(repo, 'READ'),
    studentController.downloadDocument
  );

  // Advisor / Admin list uploaded documents
  router.get(
    '/admin/onboarding/documents',
    requireRoles('ADVISOR', 'ADMIN'),
    advisorController.listDocuments
  );

  // Advisor / Admin document review
  router.patch(
    '/admin/onboarding/documents/:documentId/review',
    requireRoles('ADVISOR', 'ADMIN'),
    advisorController.reviewDocument
  );

  // Admin grace-period override
  router.post(
    '/admin/students/:studentId/onboarding/override',
    requireRoles('ADMIN'),
    advisorController.overrideGracePeriod
  );

  return {
    router,
    repo,
    progressService,
    taskService,
    documentService,
    cronService,
  };
}
