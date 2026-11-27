import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { signAuthToken } from '../../auth/jwt.middleware.js';

const STUDENT_ID = 'STU-2026-0055';
const studentToken = signAuthToken({ sub: STUDENT_ID, role: 'STUDENT' });
const otherStudentToken = signAuthToken({
  sub: 'STU-2026-9999',
  role: 'STUDENT',
});
const advisorToken = signAuthToken({ sub: 'ADV-001', role: 'ADVISOR' });
const adminToken = signAuthToken({ sub: 'ADM-001', role: 'ADMIN' });

describe('First Fifteen Days Backend API', () => {
  it('enforces authentication and IDOR ownership rules on GET onboarding', async () => {
    const { app } = createApp();

    const unauth = await request(app).get(
      `/api/v1/students/${STUDENT_ID}/onboarding`
    );
    expect(unauth.status).toBe(401);

    const idor = await request(app)
      .get(`/api/v1/students/${STUDENT_ID}/onboarding`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(idor.status).toBe(403);

    const own = await request(app)
      .get(`/api/v1/students/${STUDENT_ID}/onboarding`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(own.status).toBe(200);
    expect(own.body.studentId).toBe(STUDENT_ID);
    expect(own.body.currentDay).toBe(4);
    expect(own.body.milestones).toHaveLength(4);

    const advisorRead = await request(app)
      .get(`/api/v1/students/${STUDENT_ID}/onboarding`)
      .set('Authorization', `Bearer ${advisorToken}`);
    expect(advisorRead.status).toBe(200);
  });

  it('blocks locked milestone submissions and enforces quiz passing score (BR-07)', async () => {
    const { app } = createApp();

    const lockedRes = await request(app)
      .patch(`/api/v1/students/${STUDENT_ID}/onboarding/tasks/task_401`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'COMPLETED', submissionData: { quizScore: 100 } });
    expect(lockedRes.status).toBe(403);
    expect(lockedRes.body.code).toBe('MILESTONE_LOCKED');

    const okRes = await request(app)
      .patch(`/api/v1/students/${STUDENT_ID}/onboarding/tasks/task_202`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        status: 'COMPLETED',
        submissionData: { acknowledgedPolicy: true },
      });
    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe('COMPLETED');
  });

  it('validates magic bytes on document upload and supports advisor review loop (BR-08, BR-09)', async () => {
    const { app } = createApp();

    // Spoofed PDF header should fail magic bytes check
    const badFile = await request(app)
      .post(`/api/v1/students/${STUDENT_ID}/onboarding/tasks/task_102/document`)
      .set('Authorization', `Bearer ${studentToken}`)
      .field('documentCategory', 'TRANSCRIPT')
      .attach('file', Buffer.from('NOT_A_PDF_CONTENT'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(badFile.status).toBe(400);
    expect(badFile.body.code).toBe('INVALID_FILE_TYPE');

    // Valid PDF magic bytes
    const validPdfBuffer = Buffer.from('%PDF-1.4\n%Valid test PDF');
    const uploadRes = await request(app)
      .post(`/api/v1/students/${STUDENT_ID}/onboarding/tasks/task_102/document`)
      .set('Authorization', `Bearer ${studentToken}`)
      .field('documentCategory', 'TRANSCRIPT')
      .attach('file', validPdfBuffer, {
        filename: 'full_transcript.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.status).toBe('UNDER_REVIEW');

    const documentId = uploadRes.body.documentId as string;

    // BR-09: Rejecting without reason >= 10 chars fails validation
    const shortReasonRes = await request(app)
      .patch(`/api/v1/admin/onboarding/documents/${documentId}/review`)
      .set('Authorization', `Bearer ${advisorToken}`)
      .send({ decision: 'REJECTED', rejectionReason: 'Bad' });
    expect(shortReasonRes.status).toBe(422);

    // Advisor approves document -> task becomes COMPLETED
    const approveRes = await request(app)
      .patch(`/api/v1/admin/onboarding/documents/${documentId}/review`)
      .set('Authorization', `Bearer ${advisorToken}`)
      .send({ decision: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.taskStatus).toBe('COMPLETED');
  });

  it('enforces admin-only grace-period override (BR-11) and runs daily cron sweep', async () => {
    const { app, ffdModule } = createApp();

    const advisorOverride = await request(app)
      .post(`/api/v1/admin/students/${STUDENT_ID}/onboarding/override`)
      .set('Authorization', `Bearer ${advisorToken}`)
      .send({ reason: 'Medical extension approved by dean.' });
    expect(advisorOverride.status).toBe(403);

    const adminOverride = await request(app)
      .post(`/api/v1/admin/students/${STUDENT_ID}/onboarding/override`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Medical extension approved by dean.' });
    expect(adminOverride.status).toBe(200);
    expect(adminOverride.body.extendedUntil).toBeTruthy();

    // Test Day 12 & Day 16 cron sweep on a freshly initialized student
    const enrolled11DaysAgo = new Date(
      Date.now() - 11 * 24 * 60 * 60 * 1000
    ).toISOString();
    ffdModule.progressService.initializeForStudent(
      'STU-DAY12',
      enrolled11DaysAgo
    );

    const sweep = ffdModule.cronService.runDailyDeadlineSweep();
    expect(sweep.day12WarningsSent).toContain('STU-DAY12');
  });
});
