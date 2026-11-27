# 06 — API Contract
**Feature:** First Fifteen Days (New Student Onboarding)  
**Base URL:** `/api/v1`  
**Authentication:** `Bearer <JWT_ACCESS_TOKEN>` required on all endpoints

---

## 1. Endpoints Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/students/{studentId}/onboarding` | Fetch 15-day timer, milestones, tasks, and completion metrics. |
| `PATCH` | `/students/{studentId}/onboarding/tasks/{taskId}` | Submit task completion payload (form data, acknowledgement, quiz). |
| `POST` | `/students/{studentId}/onboarding/tasks/{taskId}/document` | Upload verification document (`multipart/form-data`). |

---

## 2. Endpoint Specifications

### 2.1 Get Student Onboarding Progress
* **Request:** `GET /api/v1/students/{studentId}/onboarding`
* **Response (`200 OK`):**

```json
{
  "studentId": "STU-2026-0055",
  "enrollmentDate": "2026-11-15T00:00:00Z",
  "currentDay": 4,
  "daysRemaining": 11,
  "completionPercentage": 25,
  "isGracePeriodExpired": false,
  "advisorContact": {
    "name": "Prof. Komal Gupta",
    "email": "komal.gupta@university.edu",
    "bookingUrl": "https://portal.university.edu/advisors/k-gupta"
  },
  "milestones": [
    {
      "id": "ms_1",
      "phaseNumber": 1,
      "title": "Days 1–3: Profile & KYC",
      "dayRange": [1, 3],
      "isUnlocked": true,
      "tasks": [
        {
          "id": "task_101",
          "milestoneId": "ms_1",
          "title": "Verify Personal & Emergency Contact Details",
          "description": "Confirm your phone number, permanent address, and guardian contact.",
          "type": "FORM",
          "isMandatory": true,
          "status": "COMPLETED",
          "dueDay": 2
        },
        {
          "id": "task_102",
          "milestoneId": "ms_1",
          "title": "Upload Government ID & Senior Secondary Transcript",
          "description": "Upload clear PDF or JPG scans for registrar verification.",
          "type": "DOCUMENT_UPLOAD",
          "isMandatory": true,
          "status": "REJECTED",
          "dueDay": 3,
          "rejectionReason": "Uploaded transcript is cropped; please re-upload full page.",
          "metadata": {
            "acceptedMimeTypes": ["application/pdf", "image/jpeg", "image/png"],
            "maxFileSizeMb": 5
          }
        }
      ]
    }
  ]
}
```

---

### 2.2 Complete or Update a Task
* **Request:** `PATCH /api/v1/students/{studentId}/onboarding/tasks/{taskId}`
* **Request Body (`application/json`):**

```json
{
  "status": "COMPLETED",
  "submissionData": {
    "acknowledgedPolicy": true,
    "timestamp": "2026-11-27T12:00:00Z"
  }
}
```

* **Response (`200 OK`):**

```json
{
  "taskId": "task_101",
  "status": "COMPLETED",
  "completionPercentage": 38,
  "onboardingCompleted": false
}
```

---

### 2.3 Upload Verification Document
* **Request:** `POST /api/v1/students/{studentId}/onboarding/tasks/{taskId}/document`
* **Headers:** `Content-Type: multipart/form-data`
* **Form Fields:**
  * `file`: Binary file (`PDF`, `JPG`, `PNG`, max `5 MB`)
  * `documentCategory`: `"GOV_ID" | "TRANSCRIPT" | "FEE_RECEIPT"`
* **Response (`201 Created`):**

```json
{
  "taskId": "task_102",
  "status": "UNDER_REVIEW",
  "fileUrl": "https://cdn.university.edu/docs/stu-2026-0055/transcript.pdf",
  "uploadedAt": "2026-11-27T12:05:00Z"
}
```

---

## 3. Standard Error Responses

| HTTP Status | Error Code | Frontend Handling |
| :--- | :--- | :--- |
| `400 Bad Request` | `INVALID_FILE_TYPE` / `FILE_TOO_LARGE` | Display inline validation error inside `DocumentUploader`. |
| `401 Unauthorized` | `TOKEN_EXPIRED` | Trigger silent token refresh or redirect to `/login`. |
| `403 Forbidden` | `MILESTONE_LOCKED` | Prevent submission and notify user to finish prerequisite phase. |
| `422 Unprocessable Entity` | `VALIDATION_FAILED` | Map field-level errors directly to `TaskExecutionDrawer` form inputs. |