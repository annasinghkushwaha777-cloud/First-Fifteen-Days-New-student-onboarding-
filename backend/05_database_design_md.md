# 05 — Database Design
**Feature:** First Fifteen Days (New Student Onboarding)  
**Database Engine:** PostgreSQL 15+

---

## 1. Entity-Relationship Diagram (ERD)

```text
+--------------------------+       1:N       +--------------------------+
| student_onboarding       | ──────────────► | student_onboarding_tasks |
|--------------------------|                 |--------------------------|
| id (PK, UUID)            |                 | id (PK, UUID)            |
| student_id (UNIQUE, FK)  |                 | onboarding_id (FK)       |
| advisor_id (FK)          |                 | milestone_id (FK)        |
| enrollment_date          |                 | task_template_id (FK)    |
| completion_percentage    |                 | status (ENUM)            |
| is_completed             |                 | submission_data (JSONB)  |
| grace_period_expired     |                 | completed_at             |
| completed_at             |                 +------------+-------------+
+--------------------------+                              │ 1:N
                                                          ▼
                                             +--------------------------+
                                             | onboarding_documents     |
                                             |--------------------------|
                                             | id (PK, UUID)            |
                                             | student_task_id (FK)     |
                                             | document_category (ENUM) |
                                             | storage_key              |
                                             | original_filename        |
                                             | mime_type                |
                                             | file_size_bytes          |
                                             | review_status (ENUM)     |
                                             | rejection_reason         |
                                             | reviewed_by (FK)         |
                                             | reviewed_at              |
                                             +--------------------------+
```

---

## 2. Table Definitions (DDL Schema)

### 2.1 `student_onboarding`
Stores the root 15-day tracking state per enrolled student.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique onboarding record ID. |
| `student_id` | `UUID` | `NOT NULL UNIQUE REFERENCES users(id)` | Student user reference. |
| `advisor_id` | `UUID` | `NULL REFERENCES users(id)` | Assigned academic advisor. |
| `enrollment_date` | `TIMESTAMPTZ` | `NOT NULL` | Day 1 anchor timestamp. |
| `completion_percentage` | `SMALLINT` | `NOT NULL DEFAULT 0 CHECK (0..100)` | Cached mandatory completion %. |
| `is_completed` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | True when all mandatory tasks complete. |
| `grace_period_expired` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | True if incomplete after Day 15. |
| `admin_override_by` | `UUID` | `NULL REFERENCES users(id)` | Admin ID if lock was manually bypassed. |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when 100% was achieved. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Record creation time. |

---

### 2.2 `onboarding_milestones` & `onboarding_task_templates` (Configuration Tables)
* **`onboarding_milestones`:** `id (UUID PK)`, `phase_number (SMALLINT 1..4)`, `title (VARCHAR)`, `start_day (SMALLINT)`, `end_day (SMALLINT)`.
* **`onboarding_task_templates`:** `id (UUID PK)`, `milestone_id (UUID FK)`, `title (VARCHAR)`, `description (TEXT)`, `task_type (VARCHAR)`, `is_mandatory (BOOLEAN)`, `due_day (SMALLINT)`, `metadata (JSONB)`, `is_active (BOOLEAN)`.

---

### 2.3 `student_onboarding_tasks`
Tracks each student's progress on individual onboarding tasks.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Student task instance ID. |
| `onboarding_id` | `UUID` | `NOT NULL REFERENCES student_onboarding(id)` | Parent onboarding record. |
| `template_id` | `UUID` | `NOT NULL REFERENCES onboarding_task_templates(id)` | Task definition reference. |
| `status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'PENDING'` | `LOCKED`, `PENDING`, `IN_PROGRESS`, `UNDER_REVIEW`, `COMPLETED`, `REJECTED`. |
| `submission_data` | `JSONB` | `NULL` | Stores form answers, quiz score, or policy ack timestamp. |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when marked `COMPLETED`. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Last state change timestamp. |

---

### 2.4 `onboarding_documents`
Tracks uploaded KYC and academic verification files (supports re-upload history).

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Document record ID. |
| `student_task_id` | `UUID` | `NOT NULL REFERENCES student_onboarding_tasks(id)` | Associated upload task. |
| `document_category` | `VARCHAR(30)` | `NOT NULL` | `GOV_ID`, `TRANSCRIPT`, `FEE_RECEIPT`. |
| `storage_key` | `TEXT` | `NOT NULL` | Private S3 object path. |
| `original_filename` | `VARCHAR(255)` | `NOT NULL` | Sanitized upload filename. |
| `mime_type` | `VARCHAR(50)` | `NOT NULL` | `application/pdf`, `image/jpeg`, `image/png`. |
| `file_size_bytes` | `INTEGER` | `NOT NULL CHECK (file_size_bytes <= 5242880)` | File size in bytes (`<= 5 MB`). |
| `review_status` | `VARCHAR(20)` | `NOT NULL DEFAULT 'UNDER_REVIEW'` | `UNDER_REVIEW`, `APPROVED`, `REJECTED`. |
| `rejection_reason` | `TEXT` | `NULL` | Mandatory when `review_status = 'REJECTED'`. |
| `reviewed_by` | `UUID` | `NULL REFERENCES users(id)` | Advisor/Admin who reviewed file. |
| `reviewed_at` | `TIMESTAMPTZ` | `NULL` | Review decision timestamp. |

---

## 3. Indexes & Performance Optimization
* `CREATE UNIQUE INDEX idx_student_onboarding_student_id ON student_onboarding(student_id);`
* `CREATE INDEX idx_student_onboarding_active_deadlines ON student_onboarding(is_completed, enrollment_date) WHERE is_completed = FALSE;` (Optimizes daily Day 12 & Day 16 cron scans).
* `CREATE UNIQUE INDEX idx_unique_student_task ON student_onboarding_tasks(onboarding_id, template_id);`
* `CREATE INDEX idx_onboarding_docs_pending ON onboarding_documents(review_status) WHERE review_status = 'UNDER_REVIEW';`