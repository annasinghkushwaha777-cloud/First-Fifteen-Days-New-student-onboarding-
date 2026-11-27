# 04 — Backend Specification
**Feature:** First Fifteen Days (New Student Onboarding)  
**Target Stack:** Node.js + TypeScript (NestJS / Express), Prisma / TypeORM, PostgreSQL, AWS S3

---

## 1. Module Directory Structure

```text
src/modules/first-fifteen-days/
├── onboarding.module.ts
├── controllers/
│   ├── student-onboarding.controller.ts
│   └── advisor-review.controller.ts
├── services/
│   ├── onboarding-progress.service.ts
│   ├── task-execution.service.ts
│   ├── document-storage.service.ts
│   └── onboarding-cron.service.ts
├── repositories/
│   └── onboarding.repository.ts
├── dto/
│   ├── complete-task.dto.ts
│   ├── upload-document.dto.ts
│   └── review-document.dto.ts
├── guards/
│   └── student-ownership.guard.ts
└── policies/
    └── onboarding-rules.engine.ts
```

---

## 2. Service Responsibilities

| Service | Key Methods | Responsibilities |
| :--- | :--- | :--- |
| **`OnboardingProgressService`** | `initializeForStudent(studentId, enrollmentDate)`<br>`getStudentProgress(studentId)` | Seeds default milestones/tasks upon enrollment; computes `currentDay`, `daysRemaining`, `completionPercentage`, and unlocks sequential phases. |
| **`TaskExecutionService`** | `submitTask(studentId, taskId, dto)`<br>`recalculateCompletion(studentId)` | Validates task type payload (form fields, quiz score, policy boolean), updates status to `COMPLETED`, and checks if 100% threshold is met. |
| **`DocumentStorageService`** | `uploadDocument(studentId, taskId, file, category)`<br>`reviewDocument(docId, reviewerId, decision, reason)` | Validates MIME/magic bytes, uploads to private S3 bucket, creates DB metadata record, and transitions task to `UNDER_REVIEW` or `REJECTED`. |
| **`OnboardingCronService`** | `runDailyDeadlineSweep()` | Runs daily to dispatch Day 12 overdue alerts and mark Day 16+ incomplete records as grace-period expired. |

---

## 3. Core Calculation & Unlock Logic (`onboarding-rules.engine.ts`)

1. **Day Counter Formula:**
   * `currentDay = Math.max(1, differenceInCalendarDays(todayUTC, enrollmentDateUTC) + 1)`
   * `daysRemaining = Math.max(0, 15 - currentDay)`
   * `isGracePeriodExpired = currentDay > 15 && !allMandatoryTasksCompleted`
2. **Completion Percentage Formula:**
   * Calculated strictly across **mandatory tasks** (`isMandatory === true`):
   * `completionPercentage = Math.round((completedMandatoryCount / totalMandatoryCount) * 100)`
   * Note: Tasks in `UNDER_REVIEW` count as submitted but **not** `COMPLETED` until verified, or count toward provisional completion if auto-approval is enabled per task config.
3. **Milestone Unlocking:**
   * Phase 1 (`Days 1–3`) is unlocked on Day 1.
   * Phase $N$ unlocks automatically when `currentDay >= phase.startDay` **OR** all mandatory tasks in Phase $N-1$ are `COMPLETED` (allowing motivated students to finish early).

---

## 4. Middleware, Guards & Validation
* **`StudentOwnershipGuard`:** Verifies `req.user.sub === req.params.studentId` for all student routes; prevents horizontal privilege escalation (IDOR).
* **File Upload Filter (`Multer` / Stream):**
  * Enforces `maxFileSize = 5 * 1024 * 1024` bytes (`5 MB`).
  * Verifies both `Content-Type` header and binary magic bytes (`file-type` library) match `application/pdf`, `image/jpeg`, or `image/png`.
* **Audit Logging:** Every status transition (`PENDING` → `UNDER_REVIEW` → `REJECTED` / `COMPLETED`) and admin override writes an immutable entry to `onboarding_audit_logs`.