# Project Bindings — <project name>

Maps each generic rule in the `security-rules` skill (`security-kit/skill/`) to the concrete helper in this repo.
Fill in every row. If the helper does not exist yet, write "none — build it" so Claude knows to create one
instead of inlining the logic. Mirror the hook-relevant regexes in `security.config.json`.

| Rule | Binding | Use in this repo |
|---|---|---|
| 18 Logout | `logoutCall` | <the client call that hits the server logout endpoint> |
| 18 Session tokens | `sessionStore` | <where sessions / token versions live; which claims the JWT carries> |
| 19 Password strength | `passwordStrengthCheck` | <server-side strength / common-pattern check> |
| 19 Session revocation | `sessionRevoke` | <call that invalidates all other sessions for a user> |
| 20 Upload (backend) | `safeUploadInterceptor` | <shared interceptor / middleware enforcing extension + MIME allow-list> |
| 20 Upload (frontend) | `safeFileInput` | <shared file input that validates picker and drag-drop> |
| 23 Security headers | `headersSource` | <CDN function / reverse proxy / helmet config that owns response headers> |
| 24 Credential inputs | `safeTextInput` | <shared input component with safe autocomplete defaults> |
| 25 Gateway path guard | `pathGuard` | <middleware that normalises the path and rejects dot segments before guards> |
| 25/26 Public routes | `publicRouteList` | <the exact list of routes that skip auth / the role check, with a reason each> |
| 26 Feature flags | `featureFlags` | <env flags that turn debug tools on (e.g. ENABLE_SWAGGER); default off> |
| 27 Portal scope | `portalScopeGuard` | <guard + generated allow-list limiting each portal's tokens; generator + CI check command> |
| 27 Signing secrets | `jwtSecretSelector` | <helper choosing the verify secret from the token's claims; env var names per portal> |
| 27/30 Endpoint maps | `endpointMaps` | <per-app endpoint constant files; lint rule preventing cross-app imports> |
| 28 Token type | `tokenTypeHelper` | <helper adding typ access/refresh; transition flag name> |
| 29 Identity header | `identityHeader` | <where the gateway sets the caller id from the verified token> |
| 29 Delegated tokens | `delegatedTokenIssuer` | <endpoint minting impersonation/delegated tokens and its business-rule check> |
| 30 Client env | `envConfig` | <the one module that reads client env vars by name> |
| 32 Ownership scope | `ownershipScope` | <helper / repository method that scopes every lookup by the caller's tenant or owner> |
| 32 Caller context | `callerContext` | <where the verified caller (user id, tenant id) is read from in handlers> |
| 33 Error filter | `errorFilter` | <global exception filter that logs details and returns a generic message + trace id> |
| 33 Secret masking | `secretMasking` | <serializer/helper that masks secrets in config read responses and logs> |
| 34 Outbound client | `outboundHttpClient` | <shared HTTP client enforcing the per-integration host allow-list and private-IP block> |
| 35 Notification sender | `notificationSender` | <feature-level send helper that picks recipients server-side and checks attachment ownership; internal-only generic send endpoint> |
| 36 Workflow guard | `workflowGuard` | <helper that checks assignee + expected state and does the conditional status update> |
| 36 Feature flag check | `featureFlagCheck` | <server-side feature flag lookup used by APIs behind flagged pages> |
| 37 OTP service | `otpService` | <OTP generate/store/verify module (CSPRNG, hashed, TTL, attempt cap)> |
| 37 Rate-limit key | `rateLimitKey` | <how the trusted client IP / account key is derived (trusted proxy hops)> |
| 38 OAuth state store | `oauthStateStore` | <server-side store for OAuth state bound to user + company, single use> |
| 39 Admin access check | `adminAccessVerifier` | <the server endpoint/check that actually grants admin or CMS access; name it so the hook can recognise a real check instead of a fallback> |
| 39 Role keys | `roleKeyAllowList` | <the exact, enumerated role/permission keys used for admin-ish UI gating> |
| 39 Server-enforced flags | `serverEnforcedFlags` | <where a security/compliance toggle shipped to the client is actually enforced server-side> |
| 40 Generated credentials | `generatedCredentialSource` | <the shared, cryptographically-random generator for app-issued passwords/PINs> |
| 41 Required config | `requiredEnvAssertion` | <the one place required env vars are asserted at startup/build time> |
| 42 Log redaction | `logRedaction` | <the shared logger's redaction list / wrapper that strips secrets and PII before logging> |
| 43 Storage cleanup | `sensitiveStorageCleanup` | <the shared hook/util that clears sensitive localStorage/sessionStorage keys on completion and on unmount> |
| 44 Socket auth | `socketAuthGuard` | <guard/interceptor that authenticates the socket and authorises every subscribe/join and client-to-server handler> |
| 44 Identity key | `identityKey` | <helper building the (user type, user id) key used for sessions, socket rooms, counters and caches> |
| 45 Status filter | `accountStatusFilter` | <central request filter checking user + company status on every request; cache and eviction> |
| 45 Onboarding routes | `onboardingAllowList` | <the explicit list of APIs a pending/unverified account may call> |
| 45 Tenant join | `tenantJoinApproval` | <the request/approval flow for joining an existing company; who approves> |
| 46 Audit log | `securityAuditLog` | <the one service/helper writing the append-only security audit table; table name and DB grants> |
| 46 Denial logging | `denialLogger` | <where 401/403 denials are logged with path, caller and IP; alert rule> |
| 47 Document renderer | `documentRenderer` | <the shared PDF/image render helper with JS off and network blocked> |
| 47 Template escaping | `templateEscaper` | <template engine / sanitiser used for user data in render templates> |
| 48 Export cell | `safeExportCell` | <the shared helper every CSV/XLSX export passes cell values through> |
| 49 Attack suite | `attackSuite` | <where the negative security tests live and the CI job that runs them on every merge> |
| 49 Route access test | `endpointAccessTest` | <the build test that fails on any route without an explicit access rule; API-to-permission matrix file> |

## Project-specific notes

- <id collisions, feature flags, intentional exceptions, known open gaps>
