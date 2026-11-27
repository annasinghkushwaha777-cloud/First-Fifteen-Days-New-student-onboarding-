# 09 — Role & Permission Matrix (RBAC)
**Feature:** First Fifteen Days (New Student Onboarding)

---

## 1. System Roles
* **`STUDENT`:** Newly enrolled student completing their own 15-day onboarding checklist.
* **`ADVISOR`:** Faculty/academic advisor assigned to a cohort of students; reviews documents and handles overdue escalations.
* **`ADMIN`:** Registrar / System Administrator with global visibility, template configuration rights, and grace-period override authority.

---

## 2. Resource & Action Permission Matrix

| Resource / Action | `STUDENT` | `ADVISOR` | `ADMIN` | Enforcement Rule / Guard |
| :--- | :---: | :---: | :---: | :--- |
| **View own onboarding progress & tasks** | **Allow** | Deny | Deny | `req.user.id === studentId` |
| **View assigned students' onboarding progress** | Deny | **Allow** | **Allow** | Advisor scoped to `advisor_id === req.user.id` |
| **View all students' onboarding progress** | Deny | Deny | **Allow** | Global read access |
| **Submit form / policy ack / quiz task** | **Allow** | Deny | Deny | Own tasks only; task must not be `LOCKED` |
| **Upload verification document (`POST /document`)** | **Allow** | Deny | Deny | Own tasks only; status must be `PENDING` or `REJECTED` |
| **Download / preview uploaded KYC document** | **Allow (Own)** | **Allow (Assigned)** | **Allow (All)** | Generates 15-min pre-signed S3 URL |
| **Approve / Reject student document** | Deny | **Allow (Assigned)** | **Allow (All)** | Requires non-empty `rejectionReason` on reject |
| **Override Day 16+ grace-period lock** | Deny | Deny | **Allow** | Writes mandatory entry to `onboarding_audit_logs` |
| **Create / edit onboarding task templates** | Deny | Deny | **Allow** | Applies to newly initialized enrollments |

---

## 3. API Endpoint Authorization Mapping

| HTTP Method & Route | Allowed Roles | Additional Policy Check |
| :--- | :--- | :--- |
| `GET /api/v1/students/{studentId}/onboarding` | `STUDENT`, `ADVISOR`, `ADMIN` | Student owns ID; Advisor assigned to student; Admin unrestricted. |
| `PATCH /api/v1/students/{studentId}/onboarding/tasks/{taskId}` | `STUDENT` | `req.user.id === studentId` and phase is unlocked. |
| `POST /api/v1/students/{studentId}/onboarding/tasks/{taskId}/document` | `STUDENT` | `req.user.id === studentId` and task type is `DOCUMENT_UPLOAD`. |
| `PATCH /api/v1/admin/onboarding/documents/{documentId}/review` | `ADVISOR`, `ADMIN` | Advisor assigned to owning student, or `ADMIN`. |
| `POST /api/v1/admin/students/{studentId}/onboarding/override` | `ADMIN` | Role must be `ADMIN`; audit reason required. |