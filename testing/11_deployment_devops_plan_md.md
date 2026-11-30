# 11 — Deployment & DevOps Plan
**Feature:** First Fifteen Days (New Student Onboarding)  
**Goal:** Production Deployment for Real Users (Frontend, Backend, Database, Storage & Cron)

---

## 1. Environment Variables Configuration

### 1.1 Frontend (`.env.production`)
```env
VITE_API_BASE_URL=https://api.yourdomain.com/api/v1
VITE_MAX_UPLOAD_SIZE_MB=5
VITE_APP_ENV=production
```

### 1.2 Backend (`.env.production`)
```env
NODE_ENV=production
PORT=8000
DATABASE_URL=postgresql://user:password@db-host:5432/onboarding_prod?sslmode=require
JWT_SECRET=<STRONG_256_BIT_SECRET>
CORS_ALLOWED_ORIGINS=https://portal.yourdomain.com

# Private Cloud Storage (AWS S3 / Cloudflare R2 / MinIO)
S3_BUCKET_NAME=onboarding-docs-private-prod
S3_REGION=ap-south-1
S3_ACCESS_KEY_ID=<YOUR_ACCESS_KEY>
S3_SECRET_ACCESS_KEY=<YOUR_SECRET_KEY>

# Cron Schedule (Daily at 00:30 UTC / 06:00 IST)
ONBOARDING_CRON_SCHEDULE="30 0 * * *"
```

---

## 2. Step-by-Step Production Deployment Sequence

### Step 1: Database & Storage Setup
1. Provision a managed PostgreSQL 15+ instance with automated daily backups enabled.
2. Run database migrations (`npx prisma migrate deploy` or `npm run migration:run`) to create `student_onboarding`, `onboarding_milestones`, `onboarding_task_templates`, `student_onboarding_tasks`, and `onboarding_documents`.
3. Seed the initial 4 milestones and mandatory/optional task templates (`npm run seed:onboarding`).
4. Create the private S3 bucket (`onboarding-docs-private-prod`), **block all public access**, enable server-side encryption (`AES-256`), and configure CORS to allow `POST` uploads from `https://portal.yourdomain.com`.

### Step 2: Backend API & Cron Worker Deployment
1. Build the production bundle (`npm run build`).
2. Deploy to your cloud host (Render, Railway, AWS ECS, or VPS with PM2/Docker).
3. Verify the health check endpoint (`GET /api/v1/health`) returns `200 OK` and confirms DB + S3 connectivity.
4. Confirm the daily background cron job is registered and running without duplicate instances.

### Step 3: Frontend Build & CDN Deployment
1. Build the static frontend bundle (`npm run build`).
2. Deploy `dist/` to Vercel, Netlify, or Cloudflare Pages.
3. Configure SPA fallback rewrites (`/* -> /index.html` with status `200`) so direct visits or browser refreshes on `/onboarding/first-fifteen-days` do not return `404`.

---

## 3. Production Security & Monitoring Checklist
* [ ] **HTTPS / SSL:** Enforced on both frontend (`portal.yourdomain.com`) and API (`api.yourdomain.com`).
* [ ] **CORS Lockdown:** `CORS_ALLOWED_ORIGINS` strictly set to your production frontend domain (no `*` wildcards).
* [ ] **Rate Limiting:** Configured on `POST /document` (max `10` uploads per student per hour) and `PATCH /tasks` (max `30` requests per minute).
* [ ] **Error Tracking:** Sentry or structured JSON logs connected for real-time 5xx and upload failure alerts.
* [ ] **Rollback Plan:** Previous Docker image / Vercel deployment tagged and ready for 1-click rollback if smoke tests fail.