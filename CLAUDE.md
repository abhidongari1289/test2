<!-- dpdp-kit:start — managed by dpdp-kit/install.sh; edit the template, not this block -->
# DPDP — MANDATORY

- Before building or changing anything that collects, shows, stores, shares, exports, corrects or deletes personal data, or touches consent, login/roles/sessions, logs, CI security, TLS, secrets or test data: use the `dpdp-controls` skill and read only the matching control file.
- Reuse this project's helpers from `.dpdp-kit/project-bindings.md`; record new decisions there.
- To check DPDP compliance or gaps, use the skill's "Assess a project" mode.

---
<!-- dpdp-kit:end -->

<!-- security-kit:start — managed by security-kit/install.sh; edit the template, not this block -->
# Security — MANDATORY

- Before writing code that touches auth/session/password, uploads, DTOs, HTML/URLs, regex, file paths, SQL, secrets, TLS, CORS, headers, CI workflows, or dependencies: use the `security-rules` skill and read only the matching category.
- Reuse this project's helpers from `.security-kit/project-bindings.md`; never re-implement a rule.
- A PreToolUse hook checks every Edit/Write/MultiEdit and blocks or warns with the rule id and the one file to read. Edit source files only with Edit/Write/MultiEdit — Bash edits bypass it.

---
<!-- security-kit:end -->

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Full-stack auth app: `backend/` (NestJS + TypeORM + PostgreSQL) and `frontend/` (React + Vite). See README.md for setup.

- Backend: `cd backend && npm run build` / `npm run start:dev` (needs `backend/.env`, see `.env.example`).
- Frontend: `cd frontend && npm run build` (type-checks) / `npm run dev` (needs `API_PROXY_TARGET` in `frontend/.env`).
- Schema lives in `backend/db/schema.sql`; TypeORM `synchronize` is off, so change the SQL file when entities change.
- No automated tests yet.

Conventions:
- All env access goes through `backend/src/config/env.ts` (fails at startup when a value is missing; no literal fallbacks).
- Session = JWT in the httpOnly `auth_session` cookie, carrying `sid` + `tv`; `JwtAuthGuard` checks the `sessions` row and `users.token_version` on every request. Anything that sets a password must call `checkPasswordStrength()` and `updatePasswordAndRevokeTokens()`.
- Identity endpoints (signup, login, forgot/reset) must not reveal whether an email is registered.
