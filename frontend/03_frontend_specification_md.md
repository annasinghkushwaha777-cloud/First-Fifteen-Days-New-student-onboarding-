# 03 — Frontend Specification
**Feature:** First Fifteen Days (New Student Onboarding)  
**Target Stack:** React + TypeScript, TanStack Query, Zustand, Tailwind CSS

---

## 1. Routing & Access Control
* **Primary Route:** `/onboarding/first-fifteen-days`
* **Route Guard (`OnboardingGuard`):**
  * Requires authenticated session with `user.role === "STUDENT"`.
  * If `user.onboardingCompleted === true`, redirect to `/dashboard`.
  * If `user.onboardingCompleted === false` and `isGracePeriodExpired === true`, lock all non-onboarding routes and force navigation to `/onboarding/first-fifteen-days`.

---

## 2. Feature Directory Structure

```text
src/features/first-fifteen-days/
├── index.ts
├── pages/
│   └── OnboardingPage.tsx
├── components/
│   ├── ProgressHeader.tsx
│   ├── MilestoneStepper.tsx
│   ├── TaskCard.tsx
│   ├── TaskExecutionDrawer.tsx
│   ├── DocumentUploader.tsx
│   └── CompletionModal.tsx
├── hooks/
│   ├── useOnboardingProgress.ts
│   ├── useCompleteTask.ts
│   └── useDocumentUpload.ts
├── services/
│   └── onboardingApi.ts
├── store/
│   └── useOnboardingStore.ts
└── types/
    └── onboarding.types.ts
```

---

## 3. TypeScript Domain Models (`onboarding.types.ts`)

```typescript
export type TaskStatus = 'LOCKED' | 'PENDING' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'COMPLETED' | 'REJECTED';
export type TaskType = 'FORM' | 'DOCUMENT_UPLOAD' | 'VIDEO_ACK' | 'QUIZ' | 'EXTERNAL_LINK';

export interface OnboardingTask {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  type: TaskType;
  isMandatory: boolean;
  status: TaskStatus;
  dueDay: number;
  rejectionReason?: string;
  metadata?: {
    videoUrl?: string;
    externalUrl?: string;
    acceptedMimeTypes?: string[];
    maxFileSizeMb?: number;
  };
}

export interface OnboardingMilestone {
  id: string;
  phaseNumber: 1 | 2 | 3 | 4;
  title: string;
  dayRange: [number, number];
  isUnlocked: boolean;
  tasks: OnboardingTask[];
}

export interface OnboardingProgressData {
  studentId: string;
  enrollmentDate: string;
  currentDay: number;
  daysRemaining: number;
  completionPercentage: number;
  isGracePeriodExpired: boolean;
  advisorContact: {
    name: string;
    email: string;
    bookingUrl: string;
  };
  milestones: OnboardingMilestone[];
}
```

---

## 4. Component Specifications

| Component | Key Props | Responsibilities & Behavior |
| :--- | :--- | :--- |
| **`OnboardingPage`** | None (Route container) | Fetches initial data via `useOnboardingProgress`, renders skeleton states while loading, and coordinates drawer/modal visibility. |
| **`ProgressHeader`** | `currentDay`, `daysRemaining`, `completionPercentage`, `isGracePeriodExpired` | Renders the 15-day countdown pill, animated progress bar, and amber/red urgency alert when `daysRemaining <= 3` or expired. |
| **`MilestoneStepper`** | `milestones`, `activeMilestoneId`, `onSelectMilestone` | Renders horizontal phase tabs on desktop and collapsible phase pills on mobile. Displays lock icons on future phases. |
| **`TaskCard`** | `task`, `currentDay`, `onOpenTask` | Renders task title, mandatory pill, status badge, overdue indicator (`dueDay < currentDay`), and contextual action button. |
| **`TaskExecutionDrawer`** | `task`, `isOpen`, `onClose`, `onSubmit` | Slide-over panel rendering the interactive form, video player, policy agreement, or `DocumentUploader` for the selected task. |
| **`DocumentUploader`** | `taskId`, `acceptedMimeTypes`, `maxFileSizeMb`, `onSuccess` | Drag-and-drop uploader enforcing client-side file type (`PDF`, `JPG`, `PNG`) and size (`<= 5 MB`) checks with upload progress bar. |
| **`CompletionModal`** | `isOpen`, `onProceed` | Displays celebratory confirmation when `completionPercentage === 100` and navigates user to `/dashboard`. |

---

## 5. State Management & Caching Strategy
* **Server State (`TanStack Query`):**
  * Query Key: `['onboarding-progress', studentId]`, `staleTime: 60_000`.
  * `useCompleteTask` performs optimistic cache updates on task completion and recalculates `completionPercentage` immediately, rolling back on API error.
* **Client UI State (`Zustand`):**
  * Stores `activeMilestoneId`, `selectedTaskId`, and unsubmitted form drafts persisted in `localStorage` under `ffd_draft_{studentId}_{taskId}`.

---

## 6. Validation, Error & Accessibility Rules
* **Client Upload Validation:** Block files exceeding `5 MB` or outside `['application/pdf', 'image/jpeg', 'image/png']` before triggering network requests.
* **Network Failure Recovery:** Display inline toast notifications with a "Retry" button; preserve user form entries in `localStorage` until confirmed `200 OK`.
* **Accessibility (WCAG AA):**
  * Stepper tabs use `role="tablist"` and `aria-current="step"`.
  * Progress bar uses `role="progressbar"` with `aria-valuenow`, `aria-valuemin="0"`, and `aria-valuemax="100"`.
  * Drawer traps focus when open and closes on `Escape`.