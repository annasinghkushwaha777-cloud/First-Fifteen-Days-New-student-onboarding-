-- 05 — Database Design: PostgreSQL 15+ DDL Schema
-- Feature: First Fifteen Days (New Student Onboarding)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('STUDENT', 'ADVISOR', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_onboarding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES users(id),
  advisor_id UUID NULL REFERENCES users(id),
  enrollment_date TIMESTAMPTZ NOT NULL,
  completion_percentage SMALLINT NOT NULL DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  grace_period_expired BOOLEAN NOT NULL DEFAULT FALSE,
  admin_override_by UUID NULL REFERENCES users(id),
  override_reason TEXT NULL,
  extended_until TIMESTAMPTZ NULL,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_number SMALLINT NOT NULL UNIQUE CHECK (phase_number BETWEEN 1 AND 4),
  title VARCHAR(255) NOT NULL,
  start_day SMALLINT NOT NULL,
  end_day SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS onboarding_task_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES onboarding_milestones(id),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  task_type VARCHAR(30) NOT NULL CHECK (task_type IN ('FORM', 'DOCUMENT_UPLOAD', 'VIDEO_ACK', 'QUIZ', 'EXTERNAL_LINK')),
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  due_day SMALLINT NOT NULL,
  metadata JSONB NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS student_onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  onboarding_id UUID NOT NULL REFERENCES student_onboarding(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES onboarding_task_templates(id),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('LOCKED', 'PENDING', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'REJECTED')),
  submission_data JSONB NULL,
  completed_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_task_id UUID NOT NULL REFERENCES student_onboarding_tasks(id) ON DELETE CASCADE,
  document_category VARCHAR(30) NOT NULL CHECK (document_category IN ('GOV_ID', 'TRANSCRIPT', 'FEE_RECEIPT')),
  storage_key TEXT NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(50) NOT NULL CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes <= 5242880),
  review_status VARCHAR(20) NOT NULL DEFAULT 'UNDER_REVIEW' CHECK (review_status IN ('UNDER_REVIEW', 'APPROVED', 'REJECTED')),
  rejection_reason TEXT NULL,
  reviewed_by UUID NULL REFERENCES users(id),
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id),
  actor_id UUID NOT NULL REFERENCES users(id),
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id UUID NOT NULL,
  previous_state JSONB NULL,
  new_state JSONB NULL,
  reason TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes from 05_database_design_md.md
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_onboarding_student_id ON student_onboarding(student_id);
CREATE INDEX IF NOT EXISTS idx_student_onboarding_active_deadlines ON student_onboarding(is_completed, enrollment_date) WHERE is_completed = FALSE;
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_student_task ON student_onboarding_tasks(onboarding_id, template_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_docs_pending ON onboarding_documents(review_status) WHERE review_status = 'UNDER_REVIEW';
