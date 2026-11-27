# 07 — Core Workflows
**Feature:** First Fifteen Days (New Student Onboarding)  
**Scope:** End-to-End Backend State Machines & Automated Transitions

---

## 1. Workflow A: Enrollment Initialization
**Trigger:** New student admission status changes to `ENROLLED` (via Enrollment Event / Webhook).

1. `OnboardingProgressService.initializeForStudent(studentId, enrollmentDate)` is invoked inside a database transaction.
2. Creates a `student_onboarding` row with `completion_percentage = 0` and `is_completed = false`.
3. Queries all active `onboarding_task_templates` across Phases 1–4 and bulk-inserts `student_onboarding_tasks`:
   * Phase 1 (`Days 1–3`) tasks are initialized as `PENDING`.
   * Phases 2–4 (`Days 4–15`) tasks are initialized as `LOCKED` (until their phase start day arrives or Phase 1 completes).
4. Emits `ONBOARDING_INITIALIZED` event so welcome email/in-app notification is dispatched.

---

## 2. Workflow B: Standard Task Completion (`FORM` / `VIDEO_ACK` / `QUIZ`)

```text
[PENDING / IN_PROGRESS]
         │
         ▼  PATCH /tasks/{taskId} (Valid Payload)
    [COMPLETED]
         │
         ├──► Recalculate completionPercentage across mandatory tasks
         ├──► Check if current phase is now 100% done ──► Unlock next phase tasks
         └──► Check if completionPercentage === 100%
                    │
                   Yes
                    ▼
          Set student_onboarding.is_completed = TRUE
          Set grace_period_expired = FALSE
          Unlock full student portal access
```

---

## 3. Workflow C: Document Upload & Advisor Verification Loop

```text
[PENDING]
    │
    ▼  POST /tasks/{taskId}/document (Valid PDF/JPG/PNG <= 5MB)
[UNDER_REVIEW] ──► File saved to S3; queued for Advisor/Admin review
    │
    ├──── Advisor Approves ────► [COMPLETED] ──► Recalculate overall %
    │
    └──── Advisor Rejects ─────► [REJECTED] (Stores rejectionReason)
                                      │
                                      ▼  Student re-uploads via POST /document
                                [UNDER_REVIEW] (New document version created)
```

---

## 4. Workflow D: 15-Day Timeline & Grace-Period Enforcement

| Timeline Window | System Behavior & State Transition |
| :--- | :--- |
| **Days 1–11** | Normal window. Phases unlock automatically as `currentDay` reaches `start_day` (or earlier if prior phase finishes). |
| **Days 12–15** | **Urgency Window:** Daily cron detects `currentDay === 12` with `is_completed = false` and sends a 72-hour warning alert to the student and assigned advisor. |
| **Day 16+** | **Grace Period Expired:** Daily cron (and real-time request check) sets `grace_period_expired = true` if mandatory tasks remain incomplete. Portal middleware restricts access to non-onboarding routes until tasks are completed or an Admin applies a manual override. |