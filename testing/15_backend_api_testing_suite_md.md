# 15 — Backend & API Testing Suite
**Feature:** First Fifteen Days (New Student Onboarding)  
**Test Runner:** Jest / Vitest + Supertest (with Test PostgreSQL DB)

---

## 1. API Endpoint & Security Test Cases

| Test ID | Endpoint | Scenario | Expected HTTP & Response | Status |
| :--- | :--- | :--- | :--- | :--- |
| `BE-01` | `GET /students/:id/onboarding` | Valid student token requests own onboarding record | `200 OK` with accurate `currentDay`, `daysRemaining`, and 4 milestones | [ ] |
| `BE-02` | `GET /students/:id/onboarding` | Request sent without `Authorization` header | `401 Unauthorized` | [ ] |
| `BE-03` | `GET /students/:id/onboarding` | Student A requests Student B's `:id` (IDOR check) | `403 Forbidden` | [ ] |
| `BE-04` | `PATCH /students/:id/onboarding/tasks/:taskId` | Student submits valid form payload for an unlocked task | `200 OK`, task status becomes `COMPLETED`, `completionPercentage` recalculates | [ ] |
| `BE-05` | `PATCH /students/:id/onboarding/tasks/:taskId` | Student attempts to complete a task in a `LOCKED` phase | `403 Forbidden` (`MILESTONE_LOCKED`) | [ ] |
| `BE-06` | `PATCH /students/:id/onboarding/tasks/:taskId` | Student completes an optional (`isMandatory: false`) task | `200 OK`, task marked `COMPLETED`, mandatory `completionPercentage` unchanged | [ ] |
| `BE-07` | `POST /students/:id/onboarding/tasks/:taskId/document` | Valid `2 MB` PDF uploaded | `201 Created`, file stored in S3, task status transitions to `UNDER_REVIEW` | [ ] |
| `BE-08` | `POST /students/:id/onboarding/tasks/:taskId/document` | File larger than `5 MB` uploaded | `400 Bad Request` (`FILE_TOO_LARGE`) | [ ] |
| `BE-09` | `POST /students/:id/onboarding/tasks/:taskId/document` | Renamed `.exe` file uploaded with `.pdf` extension | `400 Bad Request` (`INVALID_FILE_TYPE`) via magic-byte check | [ ] |
| `BE-10` | `PATCH /admin/onboarding/documents/:docId/review` | Advisor approves document | `200 OK`, document `APPROVED`, parent task `COMPLETED`, overall `%` updated | [ ] |
| `BE-11` | `PATCH /admin/onboarding/documents/:docId/review` | Advisor rejects document without `rejectionReason` | `422 Unprocessable Entity` | [ ] |
| `BE-12` | `PATCH /admin/onboarding/documents/:docId/review` | Advisor rejects document with valid `rejectionReason` | `200 OK`, task status becomes `REJECTED` with reason visible to student | [ ] |
| `BE-13` | `POST /admin/students/:id/onboarding/override` | Non-admin (`STUDENT` or `ADVISOR`) calls override endpoint | `403 Forbidden` | [ ] |
| `BE-14` | `POST /admin/students/:id/onboarding/override` | `ADMIN` applies override with audit reason | `200 OK`, `grace_period_expired` cleared, audit log row created | [ ] |

---

## 2. Database & Cron Job Verification Tests
* [ ] **Idempotent Enrollment Seed:** Calling `initializeForStudent()` twice for the same student does not throw a crash or create duplicate tasks.
* [ ] **Day Calculation Edge Cases:**
  * Same-day enrollment (`0 hours` elapsed) $\rightarrow$ `currentDay = 1`, `daysRemaining = 14`.
  * Day 15 (`14 days` elapsed) $\rightarrow$ `currentDay = 15`, `daysRemaining = 0`, `isGracePeriodExpired = false`.
  * Day 16 (`15+ days` elapsed) with `< 100%` completion $\rightarrow$ `currentDay = 16`, `daysRemaining = 0`, `isGracePeriodExpired = true`.
* [ ] **Cron Sweep Test:** Running `runDailyDeadlineSweep()` triggers Day 12 warning notifications once and does not spam duplicate alerts on re-run.