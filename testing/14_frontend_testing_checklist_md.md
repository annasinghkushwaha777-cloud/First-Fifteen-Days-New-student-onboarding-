# 14 — Frontend Testing Checklist (Unit, Component & UI)
**Feature:** First Fifteen Days (New Student Onboarding)  
**Test Runner:** Vitest + React Testing Library

---

## 1. Automated Component & Hook Tests

| Test ID | Component / Hook | Test Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| `FE-01` | `OnboardingGuard` | Logged-in student with `onboardingCompleted: false` visits `/dashboard` | Immediately redirects to `/onboarding/first-fifteen-days` | [ ] |
| `FE-02` | `OnboardingGuard` | Logged-in student with `onboardingCompleted: true` visits `/onboarding/first-fifteen-days` | Immediately redirects to `/dashboard` | [ ] |
| `FE-03` | `ProgressHeader` | `currentDay = 4`, `daysRemaining = 11`, `completionPercentage = 25` | Renders `"Day 4 of 15"`, `"11 days left"`, and `25%` progress bar width | [ ] |
| `FE-04` | `ProgressHeader` | `currentDay = 13`, `daysRemaining = 2`, `completionPercentage = 60` | Displays amber urgency warning strip and `"Contact Advisor"` link | [ ] |
| `FE-05` | `ProgressHeader` | `isGracePeriodExpired = true` | Displays sticky crimson banner stating the 15-day window has expired | [ ] |
| `FE-06` | `MilestoneStepper` | Phase 2 has `isUnlocked: false` | Renders lock icon; clicking Phase 2 does not switch active tab | [ ] |
| `FE-07` | `TaskCard` | Task has `status: "REJECTED"` and `rejectionReason: "Blurry ID"` | Displays red alert box with `"Blurry ID"` and button labeled `"Re-upload"` | [ ] |
| `FE-08` | `DocumentUploader` | User selects a `6.2 MB` PDF file | Blocks upload, triggers zero API calls, shows `"File must be under 5 MB"` | [ ] |
| `FE-09` | `DocumentUploader` | User selects a `.docx` or `.zip` file | Blocks upload, triggers zero API calls, shows `"Only PDF, JPG, or PNG allowed"` | [ ] |
| `FE-10` | `useCompleteTask` | User submits a `FORM` task and API returns `200 OK` | Optimistically updates progress bar immediately without page refresh | [ ] |
| `FE-11` | `useCompleteTask` | User submits a `FORM` task and API fails with `500` | Rolls back progress bar to previous value, shows error toast, keeps draft in `localStorage` | [ ] |
| `FE-12` | `CompletionModal` | Final mandatory task completes (`completionPercentage === 100`) | Opens `CompletionModal`; clicking `"Go to Dashboard"` navigates to `/dashboard` | [ ] |

---

## 2. Manual Browser & Responsive UI Verification
* [ ] **Mobile (`360px x 800px`):** `MilestoneStepper` scrolls horizontally without breaking page width; `TaskExecutionDrawer` opens full-screen (`100vh`).
* [ ] **Tablet (`768px x 1024px`):** Task cards stack cleanly; slide-over drawer opens smoothly from right edge.
* [ ] **Desktop (`1440px x 900px`):** Container centers cleanly (`max-width: 1120px`); keyboard navigation (`Tab`, `Enter`, `Escape`) works inside drawer and modal.
* [ ] **Slow Network Simulation (`Fast 3G`):** Skeleton loaders render cleanly on initial load; upload button disables while upload is in progress to prevent double submissions.