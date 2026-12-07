# Category 27: Separate Tokens per App / Portal (CWE-863, CWE-269)

**Bindings:** `portalScopeGuard`, `jwtSecretSelector`, `endpointMaps`

When several apps (for example an internal admin app and a customer portal) share one gateway and one signing secret, a token from the customer app is a valid token for the admin APIs unless something checks which app it belongs to.

## Rules

- Every token MUST say which app/portal it belongs to (a `portal` / `scope` claim), and the gateway MUST check it on every request: customer-portal tokens may call only the routes that portal uses (an allow-list of `METHOD /path`). Admin tokens are checked by role as before.
- Inside a portal, separate roles by claim too (for example `hrAccess` for HR users), set at **every** issuer (password, OTP, SSO, 2FA, refresh). A user who holds two roles gets the wider claim.
- Generate the allow-list from the client code; don't hand-maintain it. Add a CI check that fails when it's out of date. Use `:id` (must contain a digit) for id parameters, so `/items/:id` doesn't also match `/items/admin-report`. Record the HTTP method, and capture paths appended to a base URL (`${base}report_key`).
- Roll out in **log mode first** (log "would block", don't block), then enforce. Rollback is setting the flag back to log.
- Use a **separate signing secret per portal**, and verify each token with the secret its own claims point to. A token signed with the other portal's secret must fail, so one leaked secret can't forge the other portal's tokens. Switching secrets logs that portal out once. Use the same value in every service that signs or verifies; use a different value per environment.
- Refresh MUST NOT change portal: each refresh endpoint accepts only its own portal's tokens and carries every portal / scope / role claim forward. A refresh endpoint that re-signs only `userDetails` turns a portal token into an admin-looking token.
- A client bundle MUST NOT ship another app's API map. Split endpoint constants per app. Shared library code imports only the shared group, enforced by a lint rule (`no-restricted-imports` on the other apps' folders).
- Serve apps with different trust levels (customer portal, employee / admin app, CMS) from **separate hostnames**, not paths on one origin. Same-origin apps share `localStorage`, cookies and the impact of any XSS.

## Correct pattern

```typescript
const scope = user.roleKey === "DELEGATED_ADMIN" || user.authScope === "PORTAL_HR" ? "HR"
  : user.portal ? (user.hrAccess ? "HR" : "EMPLOYEE") : "ADMIN";
if (scope !== "ADMIN" && !isAllowed(scope, service, method, path)) throw new ForbiddenException();

const secret = isPortalToken(peek(token)) ? process.env.JWT_SECRET_PORTAL : process.env.JWT_SECRET;
jwt.verify(token, secret);
```

## Bad pattern

```typescript
jwt.verify(token, process.env.JWT_SECRET);           // BAD: one secret, any app's token passes
return jwt.sign({ userDetails }, secret);            // BAD: refresh drops portal / scope claims
export const endPoints = { ...adminApi, ...portalApi }; // BAD: both maps ship in every bundle
```
