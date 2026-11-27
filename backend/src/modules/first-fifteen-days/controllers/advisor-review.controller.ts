import type { Request, Response } from 'express';
import {
  adminOverrideSchema,
  reviewDocumentSchema,
} from '../dto/review-document.dto.js';
import type { DocumentStorageService } from '../services/document-storage.service.js';
import {
  OnboardingNotFoundError,
  type OnboardingProgressService,
} from '../services/onboarding-progress.service.js';
import { DomainRuleError } from '../services/task-execution.service.js';

export class AdvisorReviewController {
  constructor(
    private readonly documentService: DocumentStorageService,
    private readonly progressService: OnboardingProgressService
  ) {}

  listDocuments = (req: Request, res: Response): void => {
    try {
      const docs = this.documentService.listDocumentsForReviewer(
        req.user!.sub,
        req.user!.role as 'ADVISOR' | 'ADMIN'
      );
      res.status(200).json({ documents: docs });
    } catch (err) {
      this.handleError(err, res);
    }
  };

  reviewDocument = (req: Request, res: Response): void => {
    const parsed = reviewDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        status: 422,
        code: 'VALIDATION_FAILED',
        message:
          parsed.error.issues[0]?.message ?? 'Invalid review payload.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    try {
      const result = this.documentService.reviewDocument(
        String(req.params.documentId),
        req.user!.sub,
        req.user!.role as 'ADVISOR' | 'ADMIN',
        parsed.data
      );
      res.status(200).json(result);
    } catch (err) {
      this.handleError(err, res);
    }
  };

  overrideGracePeriod = (req: Request, res: Response): void => {
    const parsed = adminOverrideSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        status: 422,
        code: 'VALIDATION_FAILED',
        message:
          parsed.error.issues[0]?.message ?? 'Invalid override payload.',
      });
      return;
    }

    try {
      const updated = this.progressService.applyAdminOverride(
        String(req.params.studentId),
        req.user!.sub,
        parsed.data.reason
      );
      res.status(200).json(updated);
    } catch (err) {
      this.handleError(err, res);
    }
  };

  private handleError(err: unknown, res: Response): void {
    if (err instanceof OnboardingNotFoundError) {
      res.status(404).json({
        status: 404,
        code: err.code,
        message: err.message,
      });
      return;
    }
    if (err instanceof DomainRuleError) {
      res.status(err.status).json({
        status: err.status,
        code: err.code,
        message: err.message,
      });
      return;
    }
    res.status(500).json({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Unexpected server error.',
    });
  }
}
