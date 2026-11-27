# 08 — Business Rules
**Feature:** First Fifteen Days (New Student Onboarding)

---

## 1. Timeline & Deadline Rules
* **BR-01 (15-Day Window):** Every newly enrolled student has exactly 15 calendar days starting from `enrollmentDate` (Day 1 = enrollment date in institutional timezone) to complete all mandatory onboarding tasks.
* **BR-02 (Early Completion Allowed):** Students do not have to wait for Day 4, 8, or 13 to advance. Completing all mandatory tasks in Phase $N$ immediately unlocks Phase $N+1$.
* **BR-03 (Overdue Warning Threshold):** Any task where `currentDay > task.dueDay` and `status !== 'COMPLETED'` is flagged as overdue in API responses (`isOverdue: true`).
* **BR-04 (Day 16 Grace-Period Lock):** On Day 16 (`currentDay >= 16`), if any mandatory task is not `COMPLETED`, `isGracePeriodExpired` becomes `true` and non-onboarding portal features (course materials, exam registration, library) are locked until resolved.

---

## 2. Completion & Scoring Rules
* **BR-05 (Mandatory vs. Optional Weighting):** Only tasks with `isMandatory === true` count toward `completionPercentage` and portal unlock eligibility. Optional tasks can be completed at any time without blocking `/dashboard` access.
* **BR-06 (Document Review Blocking):** A `DOCUMENT_UPLOAD` task transitions to `UNDER_REVIEW` upon upload, but only counts toward `100%` completion once an authorized reviewer sets `review_status = 'APPROVED'`.
* **BR-07 (Readiness Quiz Passing Score):** Tasks of type `QUIZ` require a minimum score of `80%` to transition to `COMPLETED`; scores below `80%` keep the task in `IN_PROGRESS` and allow unlimited immediate retakes.

---

## 3. Document Upload & Validation Rules
* **BR-08 (File Constraints):** Uploaded files must be `PDF`, `JPG`, or `PNG` (`application/pdf`, `image/jpeg`, `image/png`) and must not exceed `5 MB` (`5,242,880 bytes`).
* **BR-09 (Mandatory Rejection Reason):** An advisor or admin cannot reject a document without providing a non-empty `rejectionReason` (minimum `10` characters) so the student knows how to fix the submission.
* **BR-10 (Version Retention):** Re-uploading a document after rejection creates a new `onboarding_documents` record rather than overwriting the rejected record, preserving full audit history.

---

## 4. Administrative Override Rules
* **BR-11 (Grace-Period Override):** Only users with the `ADMIN` role may bypass a Day 16+ grace-period lock. Overrides require a written audit reason and automatically grant a 7-day extension (`extendedUntil`).