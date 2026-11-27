import { v4 as uuidv4 } from 'uuid';
import type { ReviewDocumentDto } from '../dto/review-document.dto.js';
import type { DocumentCategory } from '../dto/upload-document.dto.js';
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  OnboardingRulesEngine,
  type RuleTask,
} from '../policies/onboarding-rules.engine.js';
import type {
  OnboardingDocumentRecord,
  OnboardingRepository,
} from '../repositories/onboarding.repository.js';
import { OnboardingNotFoundError } from './onboarding-progress.service.js';
import { DomainRuleError } from './task-execution.service.js';

export interface UploadedFileInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export class DocumentStorageService {
  constructor(private readonly repo: OnboardingRepository) {}

  uploadDocument(
    studentId: string,
    taskId: string,
    file: UploadedFileInput,
    category: DocumentCategory,
    now: Date = new Date()
  ) {
    const onboarding = this.repo.findOnboardingByStudentId(studentId);
    if (!onboarding) {
      throw new OnboardingNotFoundError(
        `Onboarding record not found for student ${studentId}`
      );
    }

    const templates = this.repo.getTaskTemplates();
    const taskRecords = this.repo.getTasksForStudent(studentId);
    const targetTask = taskRecords.find((t) => t.id === taskId);
    const targetTemplate = templates.find((t) => t.id === taskId);

    if (!targetTask || !targetTemplate) {
      throw new DomainRuleError(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);
    }

    if (targetTemplate.type !== 'DOCUMENT_UPLOAD') {
      throw new DomainRuleError(
        400,
        'VALIDATION_FAILED',
        'Task does not accept document uploads.'
      );
    }

    // RBAC matrix rule: status must be PENDING or REJECTED
    if (targetTask.status !== 'PENDING' && targetTask.status !== 'REJECTED') {
      throw new DomainRuleError(
        400,
        'VALIDATION_FAILED',
        `Cannot upload document when task status is ${targetTask.status}.`
      );
    }

    // BR-08: File size <= 5 MB
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new DomainRuleError(
        400,
        'FILE_TOO_LARGE',
        'File exceeds maximum allowed size of 5 MB.'
      );
    }

    // BR-08: MIME header & magic bytes check
    const detectedMime = OnboardingRulesEngine.detectMimeFromMagicBytes(
      file.buffer
    );
    if (
      !ALLOWED_MIME_TYPES.includes(
        file.mimetype as (typeof ALLOWED_MIME_TYPES)[number]
      ) ||
      !detectedMime ||
      detectedMime !== file.mimetype
    ) {
      throw new DomainRuleError(
        400,
        'INVALID_FILE_TYPE',
        'File must be a valid PDF, JPG, or PNG.'
      );
    }

    const docId = uuidv4();
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `onboarding-docs-private/${studentId.toLowerCase()}/${docId}-${sanitizedName}`;
    const uploadedAt = now.toISOString();

    // BR-10: Always create a new document version record
    const docRecord: OnboardingDocumentRecord = {
      id: docId,
      studentTaskId: taskId,
      studentId,
      documentCategory: category,
      storageKey,
      originalFilename: sanitizedName,
      mimeType: detectedMime,
      fileSizeBytes: file.size,
      reviewStatus: 'UNDER_REVIEW',
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: uploadedAt,
      buffer: file.buffer,
    };

    this.repo.saveDocument(docRecord);

    const previousStatus = targetTask.status;
    const updatedTasks = taskRecords.map((tr) =>
      tr.id === taskId
        ? { ...tr, status: 'UNDER_REVIEW' as const, updatedAt: uploadedAt }
        : tr
    );
    this.repo.saveTasksForStudent(studentId, updatedTasks);

    this.repo.appendAuditLog({
      studentId,
      actorId: studentId,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'onboarding_documents',
      entityId: docId,
      previousState: { status: previousStatus },
      newState: { status: 'UNDER_REVIEW', storageKey, category },
      reason: null,
    });

    return {
      taskId,
      documentId: docId,
      status: 'UNDER_REVIEW' as const,
      fileUrl: `/api/v1/students/${studentId}/onboarding/documents/${docId}/download?expires=900`,
      uploadedAt,
    };
  }

  reviewDocument(
    documentId: string,
    reviewerId: string,
    reviewerRole: 'ADVISOR' | 'ADMIN',
    dto: ReviewDocumentDto,
    now: Date = new Date()
  ) {
    const doc = this.repo.findDocumentById(documentId);
    if (!doc) {
      throw new DomainRuleError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
    }

    const onboarding = this.repo.findOnboardingByStudentId(doc.studentId);
    if (!onboarding) {
      throw new OnboardingNotFoundError('Student onboarding record not found.');
    }

    // RBAC: Advisor scoped to assigned students
    if (reviewerRole === 'ADVISOR' && onboarding.advisorId !== reviewerId) {
      throw new DomainRuleError(
        403,
        'FORBIDDEN',
        'Advisor is not assigned to this student.'
      );
    }

    const nowIso = now.toISOString();
    const updatedDoc: OnboardingDocumentRecord = {
      ...doc,
      reviewStatus: dto.decision,
      rejectionReason:
        dto.decision === 'REJECTED' ? dto.rejectionReason ?? null : null,
      reviewedBy: reviewerId,
      reviewedAt: nowIso,
    };
    this.repo.saveDocument(updatedDoc);

    const templates = this.repo.getTaskTemplates();
    const taskRecords = this.repo.getTasksForStudent(doc.studentId);
    const nextTaskStatus =
      dto.decision === 'APPROVED' ? ('COMPLETED' as const) : ('REJECTED' as const);

    const updatedTasks = taskRecords.map((tr) =>
      tr.id === doc.studentTaskId
        ? {
            ...tr,
            status: nextTaskStatus,
            completedAt: dto.decision === 'APPROVED' ? nowIso : null,
            updatedAt: nowIso,
          }
        : tr
    );

    const updatedRuleTasks: RuleTask[] = updatedTasks.map((tr) => {
      const tpl = templates.find((t) => t.id === tr.templateId)!;
      return {
        id: tr.id,
        milestoneId: tr.milestoneId,
        isMandatory: tpl.isMandatory,
        status: tr.status,
        dueDay: tpl.dueDay,
        type: tpl.type,
      };
    });

    const completionPercentage =
      OnboardingRulesEngine.calculateCompletionPercentage(updatedRuleTasks);
    const onboardingCompleted = completionPercentage === 100;

    this.repo.saveTasksForStudent(doc.studentId, updatedTasks);
    this.repo.saveOnboarding({
      ...onboarding,
      completionPercentage,
      isCompleted: onboardingCompleted,
      gracePeriodExpired: onboardingCompleted ? false : onboarding.gracePeriodExpired,
      completedAt: onboardingCompleted ? onboarding.completedAt ?? nowIso : null,
    });

    this.repo.appendAuditLog({
      studentId: doc.studentId,
      actorId: reviewerId,
      action:
        dto.decision === 'APPROVED' ? 'DOCUMENT_APPROVED' : 'DOCUMENT_REJECTED',
      entityType: 'onboarding_documents',
      entityId: doc.id,
      previousState: { reviewStatus: doc.reviewStatus },
      newState: {
        reviewStatus: dto.decision,
        taskStatus: nextTaskStatus,
        completionPercentage,
      },
      reason: dto.rejectionReason ?? null,
    });

    return {
      documentId: doc.id,
      taskId: doc.studentTaskId,
      reviewStatus: dto.decision,
      taskStatus: nextTaskStatus,
      completionPercentage,
      onboardingCompleted,
    };
  }

  listDocumentsForReviewer(reviewerId: string, role: 'ADVISOR' | 'ADMIN') {
    return this.repo
      .listAllDocuments()
      .filter((doc) => {
        if (role === 'ADMIN') return true;
        const onboarding = this.repo.findOnboardingByStudentId(doc.studentId);
        return onboarding?.advisorId === reviewerId;
      })
      .map(({ buffer: _buf, ...meta }) => ({
        ...meta,
        hasFileBytes: Boolean(_buf),
        downloadUrl: `/api/v1/students/${meta.studentId}/onboarding/documents/${meta.id}/download`,
      }));
  }

  getDocumentFile(
    documentId: string,
    requesterId: string,
    requesterRole: 'STUDENT' | 'ADVISOR' | 'ADMIN'
  ): OnboardingDocumentRecord {
    const doc = this.repo.findDocumentById(documentId);
    if (!doc) {
      throw new DomainRuleError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
    }

    if (requesterRole === 'STUDENT' && doc.studentId !== requesterId) {
      throw new DomainRuleError(403, 'FORBIDDEN', 'Access denied.');
    }

    if (requesterRole === 'ADVISOR') {
      const onboarding = this.repo.findOnboardingByStudentId(doc.studentId);
      if (onboarding?.advisorId !== requesterId) {
        throw new DomainRuleError(403, 'FORBIDDEN', 'Access denied.');
      }
    }

    return doc;
  }
}
