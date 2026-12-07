---
name: dpdp-controls
description: India DPDP Act 2023 / DPDP Rules 2025 application controls. Use BEFORE building or changing features that collect, show, store, share, export, correct or delete personal data; consent, privacy notice, DPO/grievance contact; login, SSO/MFA, roles, sessions, tokens, CAPTCHA, rate limits; audit, failed-attempt or retention logs, SIEM; CI security (SDLC, SAST, scans, security UAT), TLS, secrets, data-flow maps, test data. Also use when asked to assess a project's DPDP compliance or gaps.
---

# DPDP Controls

29 application controls, one file each in `controls/`. Every file is generic; this project's code is mapped in
`.dpdp-kit/project-bindings.md`. Control numbers follow the client DPDP application checklist row order.

## Mode A — Build or change code

1. Find the controls that match the work in the index below.
2. Read ONLY those files from `controls/`, never all of them.
3. Open `.dpdp-kit/project-bindings.md`. Reuse the helper bound to each binding name; if it says
   "none — build it", build one shared helper and record it there.
4. Ask the "Decide before building" questions that have no recorded answer under **Decisions**. Do not guess.
5. Follow the Rules and Implementation steps, then run the Verify checklist and report each item as pass / fail / not run.

## Mode B — Assess a project (gap review)

Use when asked "how DPDP compliant is this", "which controls exist", or before an audit.

1. If `.dpdp-kit/project-bindings.md` does not exist, copy `templates/project-bindings.md` there.
2. For each control, read its file, then look for evidence in the code, CI, infra and docs. Read the code; do not
   rely on design docs or older check lists alone, and note where they disagree with the code.
3. Set a status for each control:
   - **Implemented** — every Verify item is met and has evidence in the repo.
   - **Partial** — some exists; list exactly what is missing.
   - **Missing** — nothing found.
   - **Not verifiable** — lives outside the repo (cloud console, GitHub settings, feature-flag values, vendor
     contracts); name where to check.
   - **N/A** — only with a written reason.
4. Fill the bindings (file paths), status, decisions already made in code, and gaps in `.dpdp-kit/project-bindings.md`.
5. Report a summary table: control, status, top gap, evidence path. Put security findings found on the way
   (committed secrets, auth bypasses) first. Never print secret values.

Large repos: assess controls in groups (01–05, 06–12, 13–18, 19–24, 25–29) so each group gets a full read.

## Index

| # | File | Read when the work involves | Type |
|---|---|---|---|
| 01 | `01-show-privacy-notice.md` | privacy notice, collection screens, notice versions, languages | Feature |
| 02 | `02-capture-consent.md` | consent checkboxes or screens, consent records, guardian/proxy consent | Feature |
| 03 | `03-consent-withdrawal.md` | withdraw/revoke consent, stopping processing after withdrawal | Feature |
| 04 | `04-enforce-purpose-restriction.md` | using data for a new purpose, marketing, analytics, sharing with others | Feature |
| 05 | `05-remove-unnecessary-fields.md` | new form fields, DTOs, API responses, exports, outbound payloads | Feature |
| 06 | `06-integrate-sso-mfa.md` | login, SSO/IdP, OTP, second factor, account recovery | Feature |
| 07 | `07-implement-role-based-access.md` | roles, permissions, guards, admin/HR/staff access to records | Feature |
| 08 | `08-unique-ids-only.md` | user/actor identifiers, shared accounts, service accounts, IDs in logs/URLs | Feature |
| 09 | `09-auto-logout-control.md` | session timeout, idle logout, token lifetime | Feature |
| 10 | `10-sqli-xss-protection.md` | raw SQL, query builders, rendering user content, HTML/URL output | Feature |
| 11 | `11-oauth2-token-protection.md` | OAuth2 flows, JWT issue/verify, refresh tokens, token storage | Feature |
| 12 | `12-enable-rate-limits.md` | rate limits, lockout, throttling public or auth endpoints | Feature |
| 13 | `13-enable-crud-logs.md` | audit trail of create/read/update/delete on personal data | Feature |
| 14 | `14-track-failed-attempts.md` | failed logins, failed OTP/permission checks, attempt records | Feature |
| 15 | `15-retain-logs-12-months.md` | log retention, archive, expiry jobs | Infra |
| 16 | `16-forward-logs-to-siem.md` | log shipping, central log store, SIEM, alerts | Feature |
| 17 | `17-enable-delete-pipeline.md` | erasure requests, retention schedules, anonymisation, backups | Feature |
| 18 | `18-allow-user-corrections.md` | users editing their own data, correction requests | Feature |
| 19 | `19-downloadable-data.md` | "download my data", access requests, data summary export | Feature |
| 20 | `20-show-dpo-details.md` | DPO / grievance officer contact, rights-response templates | Feature |
| 21 | `21-secure-sdlc.md` | CI pipelines, branch protection, PR template, pre-commit hooks | Process |
| 22 | `22-enable-sast.md` | SAST tools (SonarQube, Semgrep, FlyingDuck), scan gates | Process |
| 23 | `23-app-vulnerability-scans.md` | dependency/SCA, container, DAST scans, scan schedule | Process |
| 24 | `24-security-uat.md` | security test plan, pentest/VAPT, release sign-off | Process |
| 25 | `25-enforce-tls.md` | CDN/load-balancer TLS, HSTS, DB TLS, outbound HTTPS clients | Infra |
| 26 | `26-store-secrets-securely.md` | API keys, passwords, env files, CI credentials, secret stores | Infra |
| 27 | `27-document-data-flows.md` | new store, integration or recipient of personal data; data-flow map | Process |
| 28 | `28-mask-pii-non-prod.md` | seeding or refreshing dev/QA/UAT data, prod copies, test fixtures | Process |
| 29 | `29-add-captcha.md` | CAPTCHA on login, OTP, sign-up, public forms | Feature |

## Rules for every control

- Cite the official DPDP Act 2023 / DPDP Rules 2025 text. Client summaries and slides are hints, not sources.
- Legal choices (retention periods, purposes, lawful basis, response deadlines) come from the organisation. Mark them
  `TBD — <owner>`; never invent them.
- Code-level security rules (SQL, XSS, secrets, TLS, uploads) are in the `security-rules` skill when it is installed;
  follow it rather than repeating it here.
- Every control ends with evidence an auditor can check: a file path, a test run, a CI run or a record.
