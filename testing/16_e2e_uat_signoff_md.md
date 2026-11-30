# 16 — End-to-End (E2E) & User Acceptance Testing (UAT) Sign-Off
**Feature:** First Fifteen Days (New Student Onboarding)  
**Purpose:** Final Real-User Simulation & Go-Live Approval

---

## 1. End-to-End Staging Scenarios (Run Before Real User Rollout)

### Scenario 1: Complete New Student Journey (Happy Path)
1. **Setup:** Create a fresh test student account (`test.student1@university.edu`) enrolled today (`Day 1`).
2. **Login & Redirect:** Log in as the test student $\rightarrow$ verify automatic landing on `/onboarding/first-fifteen-days` showing `"Day 1 of 15"` and `"0%"`.
3. **Phase 1 (Days 1–3):** Complete personal contact form and upload a sample `1 MB` PDF ID proof $\rightarrow$ verify form task turns green (`COMPLETED`) and upload task turns amber (`UNDER_REVIEW`).
4. **Advisor Approval:** Log in as test Advisor $\rightarrow$ open uploaded ID proof via pre-signed URL $\rightarrow$ click **Approve**.
5. **Early Phase Unlock:** Refresh student view $\rightarrow$ verify Phase 1 shows `100%` and Phase 2 (`Days 4–7`) automatically unlocks early.
6. **Complete Phases 2–4:** Finish policy acknowledgements, LMS activation check, and score `>= 80%` on the readiness quiz.
7. **Portal Unlock:** Verify `CompletionModal` pops up at `100%` $\rightarrow$ click **"Go to Dashboard"** $\rightarrow$ confirm `/dashboard` loads normally and persists after browser refresh.

---

### Scenario 2: Document Rejection & Re-Upload Recovery
1. **Setup:** Student uploads a sample JPG transcript.
2. **Advisor Rejects:** Advisor rejects the file with note: *"Image is too dark; please upload a clear scan."*
3. **Student Recovery:** Student refreshes onboarding page $\rightarrow$ sees red `REJECTED` badge and the exact rejection note $\rightarrow$ clicks **"Re-upload"** $\rightarrow$ uploads a valid PDF $\rightarrow$ status returns to `UNDER_REVIEW` and old rejected file remains in admin audit history.

---

### Scenario 3: Day 12 Warning & Day 16+ Grace-Period Lock
1. **Day 12 Simulation:** Update test student's `enrollment_date` in staging DB to `11 days ago` (`currentDay = 12`). Refresh page $\rightarrow$ verify amber `"3 days left"` warning banner and `"Contact Advisor"` CTA appear.
2. **Day 16 Lock Simulation:** Update `enrollment_date` to `16 days ago` (`currentDay = 17`) with incomplete mandatory tasks. Attempt to navigate directly to `/dashboard` $\rightarrow$ verify forced redirect back to `/onboarding/first-fifteen-days` with sticky crimson expired banner.
3. **Admin Override:** Log in as `ADMIN` $\rightarrow$ trigger grace-period override with reason `"Medical extension approved"` $\rightarrow$ verify student can now access `/dashboard`.

---

## 2. Go-Live Production Smoke Test (First 15 Minutes After Deploy)
* [ ] Open `https://portal.yourdomain.com` on a real smartphone (cellular data) and desktop browser.
* [ ] Verify SSL padlock is valid and zero console/CORS errors appear in browser DevTools.
* [ ] Run 1 real test student signup $\rightarrow$ complete 1 task $\rightarrow$ upload 1 file $\rightarrow$ verify S3 bucket received the private file and database recorded the state.
* [ ] Delete/archive the production smoke-test account after verification.

---

## 3. Final Release Sign-Off

| Role | Name | Verification Area | Approved | Date |
| :--- | :--- | :--- | :---: | :--- |
| **Frontend Lead** | | UI flows, mobile responsiveness, API wiring | [ ] | |
| **Backend Lead** | | Endpoints, S3 security, cron jobs, DB migrations | [ ] | |
| **QA / Product Owner** | | All E2E scenarios passed on staging | [ ] | |