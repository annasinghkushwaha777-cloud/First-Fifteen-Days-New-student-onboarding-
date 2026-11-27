# 02 — System Architecture
**Feature:** First Fifteen Days (New Student Onboarding)  
**Scope:** Backend Services, Storage, Background Workers, and External Integrations

---

## 1. High-Level Architecture Diagram

```text
+-------------------+       HTTPS / JWT       +---------------------------+
|  React Frontend   | ◄─────────────────────► |   API Gateway / Auth      |
| (Onboarding UI)   |                         +-------------+-------------+
+-------------------+                                       │
                                                            ▼
                                              +---------------------------+
                                              |   Onboarding Service      |
                                              | (Node.js / NestJS / Fast) |
                                              +--+----------+----------+--+
                                                 │          │          │
                      ┌──────────────────────────┘          │          └──────────────────────────┐
                      ▼                                     ▼                                     ▼
        +---------------------------+         +---------------------------+         +---------------------------+
        |   Primary Relational DB   |         |   Object Storage (S3)     |         |   Job Scheduler / Cron    |
        | (PostgreSQL / MySQL)      |         | (Private KYC/Docs Bucket) |         | (BullMQ / Node-Cron)      |
        +---------------------------+         +---------------------------+         +-------------+-------------+
                                                                                                  │
                                                                                                  ▼
                                                                                    +---------------------------+
                                                                                    |   Notification Service    |
                                                                                    | (Email / In-App Alerts)   |
                                                                                    +---------------------------+
```

---

## 2. Core Architectural Components

1. **Onboarding REST Service:**
   * Stateless application layer exposing `/api/v1/students/{studentId}/onboarding/*` and admin review endpoints.
   * Dynamically computes `currentDay`, `daysRemaining`, and `isGracePeriodExpired` against the student's `enrollmentDate` on read requests to avoid stale timer states.
2. **Document Storage Pipeline:**
   * Multipart files uploaded via the API are validated (MIME type, magic bytes, file size `<= 5 MB`), renamed with a UUID key, and streamed to a private cloud bucket (`onboarding-docs-private`).
   * Downloads use short-lived pre-signed URLs (`15-minute` TTL) restricted to the owning student and authorized advisors/admins.
3. **Scheduled Background Workers (Daily Cron at `00:30 UTC`):**
   * **Day 12 Urgency Worker:** Identifies students on `currentDay === 12` with `completionPercentage < 100` and dispatches warning notifications to the student and assigned advisor.
   * **Day 16 Lock Worker:** Flags accounts on `currentDay >= 16` with incomplete mandatory tasks (`isGracePeriodExpired = true`) and emits an `ONBOARDING_EXPIRED` event to the core portal access-control service.

---

## 3. Non-Functional & Security Requirements
* **Data Privacy (PII / KYC):** Government IDs and academic transcripts must be encrypted at rest (`AES-256`) and transmitted exclusively over `TLS 1.3`.
* **Idempotency:** Task completion (`PATCH`) and enrollment initialization (`POST /init`) must be idempotent so retries never duplicate tasks or inflate completion percentages.
* **Latency Targets:** `GET /onboarding` p95 response time `< 150 ms`; `POST /document` upload p95 `< 2.0 s` for a 5 MB file.