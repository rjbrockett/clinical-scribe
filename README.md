# ClinicalScribe — AI Clinical Documentation Platform

## Architecture

```
Client (React SPA)
    ↓ HTTPS
Nginx (reverse proxy, SSL termination)
    ↓ localhost:3001
Node.js / Express (API + SSE streaming)
    ├── Auth (JWT, RBAC)
    ├── SSE SOAP generation (Anthropic claude-sonnet-4-5)
    ├── Tool call: fetch_patient_history (→ RDS)
    └── pg Pool (max 10 connections)
         ↓ VPC-only
AWS RDS PostgreSQL (private subnet)
AWS Secrets Manager (DB creds, JWT secret, API key)
```

## Demo Accounts

| Role     | Email                          | Password      |
|----------|-------------------------------|---------------|
| Admin    | admin@clinicscribe.com        | Admin@123     |
| Provider | dr.chen@clinicscribe.com      | Provider@123  |
| Provider | dr.patel@clinicscribe.com     | Provider@123  |
| Provider | dr.williams@clinicscribe.com  | Provider@123  |

## Quick Start (Local Dev)

```bash
# 1. Start PostgreSQL (or use Docker)
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=clinical_scribe postgres:15

# 2. Backend
cd backend
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
npm install
npm run migrate      # Creates tables + seeds demo data
npm run dev          # Starts on :3001

# 3. Frontend
cd frontend-app
npm install
npm run dev          # Starts on :5173, proxies /api → :3001
```

## Database Schema

### `users` — Providers and admins
- `id` UUID PK, `email` UNIQUE, `password_hash`, `full_name`, `role` (provider|admin)
- `specialty`, `is_active`, `created_at`, `updated_at`

### `patients` — Deduplicated by (first, last, DOB)
- `id` UUID PK, `first_name`, `last_name`, `date_of_birth`
- UNIQUE constraint on `(first_name, last_name, date_of_birth)` — enables returning patient detection

### `templates` — Admin-managed note-shaping prompts
- `id`, `name`, `description`, `system_prompt`, `encounter_type`, `is_active`
- `created_by` FK → users, `updated_at` (enables live updates without page refresh)

### `encounters` — One per visit, holds draft state
- `id`, `patient_id` FK, `provider_id` FK, `template_id` FK
- `transcript` TEXT, `draft_json` JSONB (auto-saved every 1.5s)
- `status` (draft|finalized), `encounter_date`

### `note_versions` — Append-only audit trail
- `id`, `encounter_id` FK, `version_number` (monotone per encounter)
- `content` JSONB (full SOAP note), `saved_by` FK → users, `created_at`
- **Never updated, never deleted** — INSERT only

### `audit_log` — Immutable action log
- `id`, `user_id`, `action`, `target_type`, `target_id`, `payload` JSONB, `created_at`

## Key Design Decisions

**Streaming**: Anthropic SDK streaming + SSE. Nginx configured with `proxy_buffering off`
and `X-Accel-Buffering: no` on the `/generate` route so tokens reach the browser immediately.

**Patient history tool call**: Claude calls `fetch_patient_history(patient_id)` mid-generation.
The server intercepts, queries RDS for prior finalized notes, and returns them as tool output.
New vs. returning patient behavior is demonstrably different in the generated note.

**Draft persistence**: `encounters.draft_json` auto-saved every 1.5s via debounced PATCH.
On page load, the provider's active draft is restored from RDS — works across devices.

**Version audit trail**: Every save is an INSERT into `note_versions` with incrementing
`version_number`. Old versions are never touched. Providers can view and restore any version.

**Connection pooling**: Single `pg.Pool` initialized once at startup, max 10 connections,
shared across all requests via `getPool()` singleton.

**Secrets**: Local dev uses `.env`. Production fetches from AWS Secrets Manager at boot,
injects into `process.env`. No secrets in code or committed files.

## Non-Happy-Path Handling

1. **Clinically empty transcript**: Pre-generation keyword check. If transcript < 15 words
   and contains no clinical terms, returns `no_clinical_content` error with a clear message
   instead of generating a hallucinated SOAP note.

2. **Session expiry mid-draft**: API client intercepts 401 responses. Draft is auto-saved
   to RDS on every keystroke (debounced). On 401, user is redirected to login; draft is
   waiting for them on re-authentication from any device.

3. **Admin deactivates active provider**: `is_active = false` in DB. Next `/auth/me` check
   (on any API call) returns 401 with "Account deactivated" message. Auto-save continues
   until session expires; the last draft state is preserved in RDS.

## Infrastructure (Production)

- **EC2**: t3.small, Amazon Linux 2023, Node 20, pm2 process manager
- **RDS**: PostgreSQL 15, db.t3.micro, private subnet, `publicly_accessible = false`
- **Nginx**: Reverse proxy on 443, SSL via Let's Encrypt / ACM
- **Secrets Manager**: Single secret `clinical-scribe/production` with DB creds + keys
- **VPC**: EC2 and RDS in same VPC; RDS security group allows inbound 5432 from EC2 SG only
