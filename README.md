# AuthApp: React + NestJS + PostgreSQL authentication

A small full-stack app with sign-up, login, logout, and two ways to reset a password:

- **Forgot password (by email):** request a 6-digit code, then enter it with a new password.
- **Change password (in the app):** while logged in, enter your current password and a new one.

```
.
├── backend/            NestJS API (TypeORM + PostgreSQL, JWT in an httpOnly cookie)
│   ├── db/schema.sql   Creates the users, sessions and password_reset_codes tables
│   └── src/
│       ├── config/env.ts          Reads and validates every environment variable at startup
│       ├── auth/                  Controller, service, JWT guard, sessions, reset codes, DTOs
│       ├── users/                 User entity + repository service
│       ├── mail/                  Sends reset codes and security notices over SMTP
│       └── common/                Password strength check, global error filter
└── frontend/           React (Vite + React Router)
    └── src/
        ├── pages/                 Landing, Login, Signup, ForgotPassword, ResetPassword, ChangePassword
        ├── components/            TextField, AuthCard, PasswordRules
        ├── AuthContext.tsx        Current user, login, logout
        └── api.ts                 Calls the /api/auth endpoints
```

## Prerequisites

- Node.js 20 or newer (tested on 22)
- PostgreSQL 14 or newer
- An SMTP server for reset emails. For local development, [Mailpit](https://mailpit.axllent.org/) works well:
  `brew install mailpit && mailpit` (SMTP on port 1025, inbox at http://localhost:8025),
  or `docker run -p 1025:1025 -p 8025:8025 axllent/mailpit`.

## 1. Set up the database

```bash
# Create a role and a database (adjust the name and password)
psql -d postgres -c "CREATE ROLE auth_user WITH LOGIN PASSWORD 'choose-a-strong-password';"
psql -d postgres -c "CREATE DATABASE auth_project OWNER auth_user;"

# Create the tables
psql -h localhost -U auth_user -d auth_project -f backend/db/schema.sql
```

`users` has the required `id`, `username`, `email`, `password` (bcrypt hash), `created_at` and `updated_at`
columns, plus `token_version`, which is used to sign out every session when the password changes.

## 2. Configure and run the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL connection |
| `JWT_SECRET` | At least 32 random characters. Generate one: `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` |
| `JWT_EXPIRES_IN_SECONDS` | Session length (default 3600) |
| `CORS_ORIGINS` | Exact frontend origin(s), comma-separated, e.g. `http://localhost:5173` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Mail server for reset codes |
| `RESET_CODE_TTL_MINUTES` | How long a reset code stays valid (default 15) |
| `TRUST_PROXY_HOPS` | Number of reverse proxies in front of the API (0 when there are none) |

The API does not start if a required value is missing or invalid.

```bash
npm run start:dev      # development, with reload; listens on http://localhost:3000
# or
npm run build && npm run start:prod
```

## 3. Configure and run the frontend

```bash
cd frontend
npm install
cp .env.example .env   # API_PROXY_TARGET=http://localhost:3000
npm run dev            # http://localhost:5173
```

The Vite dev server forwards `/api` to the backend, so the browser treats the API as same-origin and the
session cookie works without extra setup. In production, serve `frontend/dist` and the API under one domain,
with a reverse proxy sending `/api` to NestJS (and set `NODE_ENV=production` so the cookie is `Secure`).

## API

All routes are under `/api/auth`. Request and response bodies are JSON.

| Method & path | Auth | Body | Result |
|---|---|---|---|
| `POST /signup` | – | `username`, `email`, `password` | `201` with a generic message |
| `POST /login` | – | `email`, `password` | Sets the `auth_session` cookie, returns `{ user }` |
| `GET /me` | cookie | – | `{ user: { id, username, email } }` |
| `POST /logout` | cookie | – | Revokes the session on the server and clears the cookie |
| `POST /forgot-password` | – | `email` | Emails a 6-digit code if the account exists (same response either way) |
| `POST /reset-password` | – | `email`, `code`, `newPassword` | Sets the new password and signs out every session |
| `POST /change-password` | cookie | `currentPassword`, `newPassword` | Signs out other sessions and keeps this one logged in |

## How authentication works

- Passwords are hashed with bcrypt (cost 12) and checked against a server-side policy: 8–72 characters,
  at least one letter and one number, not a common password, and not containing the username or email.
- On login, the server creates a row in `sessions` and signs a JWT carrying the user id, session id and token
  version. The JWT is sent only as an `httpOnly`, `SameSite=Strict` cookie, so page scripts cannot read it.
- Every authenticated request checks the JWT signature, that the session has not been revoked, and that the
  token version still matches. Logout revokes the session. A password change or reset bumps the token version,
  which signs out every device at once.
- Reset codes come from a cryptographically secure random generator. Only their SHA-256 hash is stored, each
  code works once, expires after 15 minutes, and stops working after 5 wrong attempts.
- Sign-up, login and forgot-password give the same response whether or not an email is registered, so they
  can't be used to find out who has an account. Requests are rate-limited per IP, and an email is locked for
  15 minutes after 5 failed logins.
- Requests are validated with `class-validator`. Unknown fields are rejected, and unexpected server errors
  return a generic message with a trace id while the details are logged on the server.
