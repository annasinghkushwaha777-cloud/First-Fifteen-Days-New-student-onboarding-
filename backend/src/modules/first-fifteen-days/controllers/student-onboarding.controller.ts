import type { Request, Response } from 'express';
import { completeTaskSchema } from '../dto/complete-task.dto.js';
import { uploadDocumentSchema } from '../dto/upload-document.dto.js';
import type { DocumentStorageService } from '../services/document-storage.service.js';
import {
  OnboardingNotFoundError,
  type OnboardingProgressService,
} from '../services/onboarding-progress.service.js';
import {
  DomainRuleError,
  type TaskExecutionService,
} from '../services/task-execution.service.js';

export class StudentOnboardingController {
  constructor(
    private readonly progressService: OnboardingProgressService,
    private readonly taskService: TaskExecutionService,
    private readonly documentService: DocumentStorageService
  ) {}

  getProgress = (req: Request, res: Response): void => {
    try {
      const data = this.progressService.getStudentProgress(
        String(req.params.studentId)
      );
      res.status(200).json(data);
    } catch (err) {
      this.handleError(err, res);
    }
  };

  completeTask = (req: Request, res: Response): void => {
    const parsed = completeTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        status: 422,
        code: 'VALIDATION_FAILED',
        message: 'Invalid task submission payload.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    try {
      const result = this.taskService.submitTask(
        String(req.params.studentId),
        String(req.params.taskId),
        parsed.data
      );
      res.status(200).json(result);
    } catch (err) {
      this.handleError(err, res);
    }
  };

  uploadDocument = (req: Request, res: Response): void => {
    if (!req.file) {
      res.status(400).json({
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'A document file is required.',
      });
      return;
    }

    const parsed = uploadDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        status: 422,
        code: 'VALIDATION_FAILED',
        message: 'Invalid documentCategory. Must be GOV_ID, TRANSCRIPT, or FEE_RECEIPT.',
      });
      return;
    }

    try {
      const result = this.documentService.uploadDocument(
        String(req.params.studentId),
        String(req.params.taskId),
        {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          buffer: req.file.buffer,
        },
        parsed.data.documentCategory
      );
      res.status(201).json(result);
    } catch (err) {
      this.handleError(err, res);
    }
  };

  downloadDocument = (req: Request, res: Response): void => {
    try {
      const doc = this.documentService.getDocumentFile(
        String(req.params.documentId),
        req.user!.sub,
        req.user!.role
      );
      if (!doc.buffer) {
        res.status(404).json({
          status: 404,
          code: 'FILE_NOT_AVAILABLE',
          message: 'Seeded placeholder document has no binary file bytes. Upload a file to preview it.',
        });
        return;
      }
      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${doc.originalFilename}"`
      );
      res.status(200).send(doc.buffer);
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
