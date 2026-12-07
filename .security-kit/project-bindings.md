# Project Bindings — AuthApp

Maps each generic rule in the `security-rules` skill (`security-kit/skill/`) to the concrete helper in this repo.
Fill in every row. If the helper does not exist yet, write "none — build it" so Claude knows to create one
instead of inlining the logic. Mirror the hook-relevant regexes in `security.config.json`.

| Rule | Binding | Use in this repo |
|---|---|---|
| 18 Logout | `logoutCall` | `AuthContext.logout()` (frontend/src/AuthContext.tsx) → `POST /api/auth/logout` before clearing user state |
| 18 Session tokens | `sessionStore` | `sessions` table + `SessionsService` (backend/src/auth/sessions.service.ts); JWT claims `sub`, `sid`, `tv` (users.token_version), `typ: access`; checked by `JwtAuthGuard` |
| 19 Password strength | `passwordStrengthCheck` | `checkPasswordStrength()` in backend/src/common/password-strength.ts |
| 19 Session revocation | `sessionRevoke` | `UsersService.updatePasswordAndRevokeTokens()` (bumps token_version) + `SessionsService.revokeAllForUser()` |
| 20 Upload (backend) | `safeUploadInterceptor` | n/a: feature not present in this project |
| 20 Upload (frontend) | `safeFileInput` | n/a: feature not present in this project |
| 23 Security headers | `headersSource` | n/a: feature not present in this project |
| 24 Credential inputs | `safeTextInput` | `TextField` (frontend/src/components/TextField.tsx), `kind` prop sets autocomplete |
| 25 Gateway path guard | `pathGuard` | n/a: feature not present in this project |
| 25/26 Public routes | `publicRouteList` | signup, login, forgot-password, reset-password (backend/src/auth/auth.controller.ts); all others use `JwtAuthGuard` |
| 26 Feature flags | `featureFlags` | n/a: feature not present in this project |
| 27 Portal scope | `portalScopeGuard` | n/a: feature not present in this project |
| 27 Signing secrets | `jwtSecretSelector` | n/a: feature not present in this project |
| 27/30 Endpoint maps | `endpointMaps` | n/a: feature not present in this project |
| 28 Token type | `tokenTypeHelper` | `AuthService.issueSession()` sets `typ: 'access'`; `JwtAuthGuard` rejects any other typ. No refresh tokens. Reset uses hashed one-time codes, not JWTs |
| 29 Identity header | `identityHeader` | none: identity is read only from the verified cookie JWT via `@CurrentUser()` |
| 29 Delegated tokens | `delegatedTokenIssuer` | n/a: feature not present in this project |
| 30 Client env | `envConfig` | frontend/vite.config.ts reads `API_PROXY_TARGET` on the Node side only; no `VITE_*` vars |
| 32 Ownership scope | `ownershipScope` | n/a: feature not present in this project |
| 32 Caller context | `callerContext` | `@CurrentUser()` in backend/src/auth/jwt-auth.guard.ts |
| 33 Error filter | `errorFilter` | `AllExceptionsFilter` (backend/src/common/http-exception.filter.ts) |
| 33 Secret masking | `secretMasking` | n/a: feature not present in this project |
| 34 Outbound client | `outboundHttpClient` | n/a: feature not present in this project |
| 35 Notification sender | `notificationSender` | `MailService` (backend/src/mail/mail.service.ts); recipients always from the user record |
| 36 Workflow guard | `workflowGuard` | n/a: feature not present in this project |
| 36 Feature flag check | `featureFlagCheck` | n/a: feature not present in this project |
| 37 OTP service | `otpService` | `PasswordResetService` (backend/src/auth/password-reset.service.ts) |
| 37 Rate-limit key | `rateLimitKey` | `@nestjs/throttler` on `req.ip` with `trust proxy` = `TRUST_PROXY_HOPS`; per-email login lockout in `LoginAttemptsService` |
| 38 OAuth state store | `oauthStateStore` | n/a: feature not present in this project |
| 39 Admin access check | `adminAccessVerifier` | n/a: feature not present in this project |
| 39 Role keys | `roleKeyAllowList` | n/a: feature not present in this project |
| 39 Server-enforced flags | `serverEnforcedFlags` | n/a: feature not present in this project |
| 40 Generated credentials | `generatedCredentialSource` | n/a: feature not present in this project |
| 41 Required config | `requiredEnvAssertion` | `config` in backend/src/config/env.ts (`requireEnv`) |
| 42 Log redaction | `logRedaction` | n/a: feature not present in this project |
| 43 Storage cleanup | `sensitiveStorageCleanup` | not needed: reset flow passes the email in router state; no localStorage/sessionStorage |
| 44 Socket auth | `socketAuthGuard` | n/a: feature not present in this project |
| 44 Identity key | `identityKey` | n/a: feature not present in this project |
| 45 Status filter | `accountStatusFilter` | n/a: feature not present in this project |
| 45 Onboarding routes | `onboardingAllowList` | n/a: feature not present in this project |
| 45 Tenant join | `tenantJoinApproval` | n/a: feature not present in this project |
| 46 Audit log | `securityAuditLog` | n/a: feature not present in this project |
| 46 Denial logging | `denialLogger` | n/a: feature not present in this project |
| 47 Document renderer | `documentRenderer` | n/a: feature not present in this project |
| 47 Template escaping | `templateEscaper` | n/a: feature not present in this project |
| 48 Export cell | `safeExportCell` | n/a: feature not present in this project |
| 49 Attack suite | `attackSuite` | n/a: feature not present in this project |
| 49 Route access test | `endpointAccessTest` | n/a: feature not present in this project |

## Project-specific notes

- Login lockout and throttler counters are in-memory: move them to Redis before running more than one API instance.
- Sign-up is enumeration-safe: a duplicate email gets the same 201 response, and the existing owner gets an email.
