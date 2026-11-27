# 01 — Product Requirements Document (PRD)
**Feature:** First Fifteen Days (New Student Onboarding)  
**Module Owner:** Frontend Engineering  
**Status:** Approved for Implementation

---

## 1. Problem Statement & Objective
* **Problem:** Newly enrolled students frequently miss mandatory administrative, academic, and digital setup steps during their first two weeks, causing delayed LMS access, unverified academic records, and advisor bottlenecks.
* **Objective:** Provide a structured, self-paced 15-day onboarding module that guides students through mandatory setup milestones with real-time progress tracking, document verification, and deadline alerts.

---

## 2. Target Users & Personas
* **Primary User — New Student:** Newly admitted undergraduate or postgraduate student completing required onboarding steps across mobile and desktop.
* **Secondary User — Academic Advisor / Admin (Context Only):** Reviews uploaded verification documents and receives escalation requests when a student falls behind schedule.

---

## 3. Functional Requirements & User Stories

### Epic 1: Progress Tracking & Phase Navigation
* **US-1.1:** As a student, I want to view a 15-day countdown banner and overall completion percentage so I know how much time and work remains.
* **US-1.2:** As a student, I want tasks organized into 4 chronological phases so I am not overwhelmed on Day 1:
  * **Phase 1 (Days 1–3):** Profile & Identity Verification (KYC)
  * **Phase 2 (Days 4–7):** Campus Orientation & Policy Acknowledgements
  * **Phase 3 (Days 8–12):** Course Registration & Digital Tool Activation (Email, LMS)
  * **Phase 4 (Days 13–15):** Readiness Check & Portal Unlock

### Epic 2: Task Execution & Document Uploads
* **US-2.1:** As a student, I want to complete multiple task formats (profile forms, policy checkboxes, video acknowledgements, file uploads, readiness quizzes) inside a single workspace.
* **US-2.2:** As a student, I want to upload ID proofs and transcripts (`PDF`, `JPG`, `PNG` up to 5 MB) and see whether a file is pending review, approved, or rejected with an explanation.

### Epic 3: Deadlines & Portal Transition
* **US-3.1:** As a student, I want clear overdue warnings starting on Day 12 for incomplete mandatory tasks, along with a one-click CTA to contact my advisor.
* **US-3.2:** As a student, once all mandatory tasks reach 100%, I want my onboarding marked complete and my full student dashboard unlocked.

---

## 4. Acceptance Criteria (Definition of Done)
* [ ] Authenticated students with incomplete onboarding are automatically redirected to `/onboarding/first-fifteen-days`.
* [ ] Completing any task immediately recalculates the top progress bar via optimistic UI updates without a page reload.
* [ ] Rejected documents display the reviewer's rejection note inline and allow immediate re-upload.
* [ ] Students past Day 15 with incomplete mandatory tasks see a persistent grace-period restriction banner blocking non-onboarding portal routes.
* [ ] Responsive layout verified across mobile (`360px+`) and desktop (`1280px+`) viewports.

---

## 5. Out of Scope (v1)
* Admin/Advisor document approval dashboard (covered in the Admin Portal module).
* Automated email/SMS reminder triggers (handled by backend notification workers).
* Tuition fee payment processing (handled by Finance module; only payment receipt upload is supported here).