---
name: security-rules
description: Secure-coding rules (SAST + VAPT) for this repo. Use BEFORE writing or editing code that touches login/logout/password/session/JWT, gateway/auth/role guards, public routes, token refresh, multi-portal tokens, frontend build config, shell commands, record lookups by id, error responses, outbound HTTP to configurable URLs, email/notification sending, approvals and workflow state, OTPs, OAuth/SSO callbacks, client-side permission checks, generated or fallback credentials, required env config, logging, client storage, WebSockets/real-time channels, account status/pending accounts/tenant joining, audit logging, server-side PDF rendering, CSV/Excel exports, security tests/fix rounds, file upload, request DTOs or validation, HTML/href/<script>/dangerouslySetInnerHTML, regex built from variables, file paths, SQL, secrets/crypto, TLS, CORS, security headers, autocomplete, GitHub Actions, or new dependencies.
---

# Security Rules

1. Find the categories that match the code you are about to write in the index below.
2. Read ONLY those files from `categories/` — never all of them.
3. Check `.security-kit/project-bindings.md` for this project's helper for that rule, and reuse it.
4. Write the correct pattern the first time. The PreToolUse hook blocks or warns on violations, citing the rule id and category.

## Index

| # | File | Read when the code involves | Hook rule ids |
|---|---|---|---|
| 1 | `01-prototype-pollution.md` | `for...in`, copying/merging objects with dynamic keys | `prototype-pollution` |
| 2 | `02-non-literal-regexp.md` | `new RegExp(variable)` | `non-literal-regexp` |
| 3 | `03-xss-href.md` | variables in `href`, links in HTML/email templates | `var-in-href` |
| 4 | `04-xss-script-tag.md` | server-rendered HTML, variables inside `<script>` | `var-in-script` |
| 5 | `05-dangerously-set-inner-html.md` | rendering HTML strings in React | `dangerous-html` |
| 6 | `06-path-traversal.md` | `path.join/resolve`, reading/writing files by name | `path-traversal` |
| 7 | `07-sql-injection.md` | raw SQL, query builders, dynamic columns, search/sort/filter keys from the request, ORDER BY direction | `sql-string`, `sql-template-literal` |
| 8 | `08-unsafe-format-strings.md` | logging with interpolated values | — |
| 9 | `09-insecure-tls.md` | HTTPS agents, TLS options | `tls-bypass` |
| 10 | `10-hardcoded-secrets.md` | JWT signing, HMAC, ciphers, API keys, secret scanning | `hardcoded-secret` |
| 11 | `11-insecure-object-assign.md` | merging request data into objects | `object-assign-request` |
| 12 | `12-incomplete-sanitization.md` | `.replace()` for escaping/sanitizing | `incomplete-sanitization` |
| 13 | `13-document-write.md` | `document.write`, writing HTML into new windows or iframes | `document-write` |
| 14 | `14-github-actions-pinning.md` | `.github/workflows` | `gha-mutable-tag` |
| 15 | `15-uv-dependency-cooldown.md` | Python `pyproject.toml` / uv | — |
| 16 | `16-cors.md` | CORS config, origin validation at startup | `cors-wildcard` |
| 17 | `17-eval.md` | `eval`, `new Function`, string timers, form-config or template expressions, show/hide conditions | `eval` |
| 18 | `18-logout-session-revocation.md` | logout, token refresh, login/session creation, role or status changes, deactivation, external accounts and links to revoke | `logout-client-only` |
| 19 | `19-password-change.md` | setting/changing/resetting passwords | `password-strength`, `password-session-revoke` |
| 20 | `20-file-upload.md` | upload endpoints, file inputs, serving uploads, malware scanning | `upload-unvalidated`, `upload-script-types` |
| 21 | `21-input-bounds.md` | DTOs, class-validator, Pydantic models, form limits | `dto-unbounded-string`, `dto-unbounded-array`, `dto-email` |
| 22 | `22-user-enumeration.md` | forgot password, OTP, sign-up, login errors, response timing, rate limits on identity endpoints | `user-enumeration` |
| 23 | `23-security-headers.md` | response headers, CSP, iframes, inline scripts | — |
| 24 | `24-autocomplete.md` | login/OTP/password inputs | `autocomplete-on` |
| 25 | `25-gateway-path-matching.md` | gateway / proxy auth or role guards, public-route or skip lists, forwarding paths | — |
| 26 | `26-open-routes.md` | new routes or controllers, public endpoints, API docs (Swagger), health checks, registry/admin endpoints, proxy routes, system-to-system/API-key auth, role management, unused endpoints, SQL logging, destructive migrations | — |
| 27 | `27-multi-portal-token-separation.md` | several apps/portals sharing a gateway or secret, portal/role claims, per-app endpoint maps, refresh endpoints, hostnames per app | — |
| 28 | `28-token-type.md` | issuing access/refresh tokens, refresh endpoints, auth guards | — |
| 29 | `29-identity-from-verified-token.md` | reading the caller id, identity headers, impersonation / delegated tokens, decoding JWTs | — |
| 30 | `30-frontend-build-exposure.md` | bundler config (minify, source maps, console strip), client env vars, CSP, token storage, tokens in URLs | — |
| 31 | `31-command-injection.md` | `child_process` (`exec`, `execSync`, `spawn` with shell), running CLI tools (zip, image, PDF), uploaded file names in commands | — |
| 32 | `32-object-ownership.md` | loading, updating, deleting or downloading records by id; bulk endpoints; ids taken from the request; download links and queued jobs | — |
| 33 | `33-sensitive-data-in-responses.md` | error handling and exception filters, 4xx vs 500 mapping, debug/diagnostic output, config/credential read endpoints, public endpoint DTOs, logging request data | — |
| 34 | `34-outbound-url-allowlist.md` | server-side HTTP calls to configurable URLs (webhooks, integrations, callbacks, URL fetch) | — |
| 35 | `35-outbound-email-abuse.md` | sending email/SMS/push, notification endpoints, attachments by id, bulk or reminder mails, sent-mail history | — |
| 36 | `36-server-side-business-rules.md` | approvals and status changes, submitting on a user's behalf, feature flags, money/role/status fields, rules that exist only in a form, multi-step flows, compliance/KYC status | — |
| 37 | `37-otp-and-one-time-secrets.md` | generating or verifying OTPs, reset codes, generated file passwords, API keys, rate limiting, lockout, stored email/notification records | — |
| 38 | `38-oauth-connect-and-sso-flows.md` | OAuth "connect" flows, SSO login callbacks, `state`, `nonce`, ID-token claims, redirect URLs, matching users from an identity provider, password login for SSO users | — |
| 39 | `39-client-side-authorization.md` | showing/hiding actions by role or permission, admin checks in the UI, sessionStorage/localStorage used for an access decision, feature flags around permissions, security/compliance flags | `client-authz-fallback`, `client-authz-substring` |
| 40 | `40-predictable-fallback-credentials.md` | generating or displaying a password/PIN, a default or fallback credential value | `weak-fallback-credential` |
| 41 | `41-required-config-fail-closed.md` | service URLs/hosts read from env, build-time config resolution, config profiles per environment | `hardcoded-fallback-url` |
| 42 | `42-logging-secrets-and-pii.md` | console/logger calls involving tokens, auth responses, or a full user/request object | `log-secret-or-pii` |
| 43 | `43-client-storage-cleanup.md` | writing PII or an identifier to localStorage/sessionStorage for a multi-step flow | `storage-pii-leftover` |
| 44 | `44-real-time-channels.md` | WebSockets, STOMP, Socket.IO, SSE, subscriptions/rooms, `@MessageMapping` / `@SubscribeMessage` handlers, push notifications, unread counters | `socket-client-room` |
| 45 | `45-account-state-and-tenant-joining.md` | sign-up, pending/unapproved accounts, account or company status checks, deactivation, joining a company by email domain, moving users between companies | — |
| 46 | `46-security-audit-trail.md` | audit logs, role/permission changes, signatures and on-behalf-of actions, logging authorization denials, security alerts | — |
| 47 | `47-server-side-document-rendering.md` | HTML-to-PDF or image rendering (Puppeteer, Playwright, wkhtmltopdf, WeasyPrint), certificate/contract/report generation, server-built email HTML | `render-unescaped-html` |
| 48 | `48-export-formula-injection.md` | CSV/TSV/XLSX/Google Sheets exports, ExcelJS/SheetJS/openpyxl writes, spreadsheet imports | `export-formula` |
| 49 | `49-security-regression-testing.md` | security fixes, route access-rule tests, API-to-permission matrix, attack/negative test suites in CI, data clean-up after a fix | — |
| — | `sca-dependencies.md` | adding or upgrading packages | — |

Severity per rule id can be overridden in `.security-kit/security.config.json` (`block` / `warn` / `off`).
