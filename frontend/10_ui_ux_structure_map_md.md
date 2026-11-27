# 10 — UI/UX Structure Map
**Feature:** First Fifteen Days (New Student Onboarding)

---

## 1. User Navigation Flow

```text
[Student Login]
      │
      ▼
(onboardingCompleted?) ── Yes ──► [/dashboard (Main Portal)]
      │
      No
      ▼
[/onboarding/first-fifteen-days]
      │
      ├──► View ProgressHeader (Day X of 15 | X% Complete)
      ├──► Select Phase in MilestoneStepper (Days 1–3, 4–7, 8–12, 13–15)
      └──► Click TaskCard Action
                 │
                 ▼
        [TaskExecutionDrawer]
           ├── FORM / QUIZ ────────► Submit ──► Optimistic Progress Update
           ├── VIDEO / POLICY ─────► Acknowledge ─► Optimistic Progress Update
           └── DOCUMENT_UPLOAD ────► Upload File ─► Status: UNDER_REVIEW
                 │
                 ▼
      (completionPercentage === 100%?)
                 │
                Yes
                 ▼
         [CompletionModal] ──► Click "Go to Dashboard" ──► [/dashboard]
```

---

## 2. Screen Layout Wireframe (Desktop `>= 1024px`)

```text
+-----------------------------------------------------------------------+
| TOP NAV: University Logo                  [Need Help?] [Student Menu] |
+-----------------------------------------------------------------------+
| PROGRESS HEADER                                                       |
| First Fifteen Days Onboarding                  [ Day 4 of 15 | 11d ]  |
| [=========>-----------------------------------] 25% Mandatory Done    |
+-----------------------------------------------------------------------+
| MILESTONE STEPPER                                                     |
| [1. Days 1–3 (Active)]  [2. Days 4–7]  [3. Days 8–12]  [4. Days 13–15]|
+-----------------------------------------------------------------------+
| PHASE 1 TASK LIST                                                     |
| +-------------------------------------------------------------------+ |
| | [✓] Verify Personal & Emergency Contact Details     [COMPLETED]   | |
| |     Mandatory • Due Day 2                            [View ->]    | |
| +-------------------------------------------------------------------+ |
| | [!] Upload Government ID & Transcript               [REJECTED]    | |
| |     Alert: Uploaded transcript is cropped; re-upload full page.   | |
| |     Mandatory • Due Day 3                         [Re-upload ->]  | |
| +-------------------------------------------------------------------+ |
+-----------------------------------------------------------------------+
```

---

## 3. Responsive Breakpoint Rules

| Viewport | Layout Adaptation |
| :--- | :--- |
| **Mobile (`< 768px`)** | Single-column layout; `MilestoneStepper` collapses into a horizontal scrollable pill bar; `TaskExecutionDrawer` expands to a `100vh` full-screen sheet. |
| **Tablet (`768px – 1023px`)** | Single-column task list with `480px` slide-over drawer from the right edge. |
| **Desktop (`>= 1024px`)** | Centered `1120px` max-width container; 4-column equal-width `MilestoneStepper`; `540px` right slide-over `TaskExecutionDrawer`. |

---

## 4. Visual State & Status Matrix

| Task State | Badge Color | Left Icon | Primary Button Label |
| :--- | :--- | :--- | :--- |
| `LOCKED` | Neutral Gray | Lock Icon | `Locked` (Disabled) |
| `PENDING` | Slate / Blue | Circle Outline | `Start Task` |
| `IN_PROGRESS` | Indigo | Half-filled Circle | `Resume` |
| `UNDER_REVIEW` | Amber | Clock Icon | `View Submission` |
| `COMPLETED` | Emerald Green | Checkmark Circle | `Review` |
| `REJECTED` | Crimson Red | Warning Triangle | `Re-upload` / `Fix Now` |

---

## 5. Urgency & Edge-Case Banner States
* **Normal State (Days 1–11):** Standard neutral header card with blue progress fill.
* **Warning State (Days 12–15 with incomplete mandatory tasks):** Amber alert strip inside `ProgressHeader` displaying *"3 days left to finish mandatory setup"* + `"Contact Advisor"` link.
* **Grace Period Expired (Day 16+):** Full-width crimson sticky banner at top of viewport stating *"Your 15-day onboarding window has expired. Complete mandatory tasks below to restore full portal access."*