# Category 45: Account State and Tenant Membership Are Checked by the Server (CWE-285, CWE-613, CWE-863)

**Bindings:** `accountStatusFilter`, `onboardingAllowList`, `tenantJoinApproval`

Signing up, waiting for approval, being active, being deactivated and having your company suspended are different states with different rights. If the token doesn't carry the state and the server doesn't check it, a just-registered or deactivated user gets the same access as an approved one. If an email domain is enough to join a company, anyone with that domain is inside the tenant.

## Rules

- Every account state that limits access (pending, unverified, rejected, suspended, deactivated, locked) has its own role or scope in the token, set at **every** issuer (password, OTP, SSO, refresh).
- A pending or unverified account gets an explicit **allow-list** of onboarding APIs (complete profile, upload documents, check status, logout). Everything else returns 403. Never "everything except a few".
- One central request filter checks the **user's and the company's** current status on every request (cached for a short time, and the cache entry dropped on any status change). Status checked only at login, in the menu or in the UI means a deactivated user keeps working through scripts.
- Deactivation, rejection, suspension and company deactivation also revoke the user's tokens and sessions (category 18) and external access (category 18, downstream revocation).
- An email domain match is a **hint**, never authorisation. Joining an existing company (tenant) is a request that someone inside it with the right role approves. Until then the account stays pending, with no access to that company's data.
- The company a new account is linked to comes from the approved request, never from a `companyId` or domain in the sign-up body.
- Moving a user between companies, or adding them to a second one, is an admin action with an ownership check (category 36) and an audit entry (category 46).
- Approval changes the state on the server and re-issues the token. The old pending token stops working at once (token version, category 18).
- When a fix tightens state rules, migrate existing accounts too: users who joined under the old rule go back to pending until reviewed (category 49).
- Test: register and call a normal API with the pending token; deactivate a user and the company and replay their token; sign up with a company's domain and check no company data is visible before approval. Each is refused.

## Correct pattern

```typescript
// login / refresh
const token = sign({ sub: user.id, typ: "access", userType, status: user.status, ver: user.tokenVersion });

// global guard
async canActivate(ctx: ExecutionContext) {
  const caller = getCaller(ctx);
  const { userStatus, companyStatus } = await this.status.get(caller); // short TTL, evicted on change
  if (userStatus !== "ACTIVE" || companyStatus !== "ACTIVE") {
    return userStatus === "PENDING" && ONBOARDING_ROUTES.has(routeKey(ctx));
  }
  return true;
}

// sign-up: a domain only suggests a company
await this.joinRequests.create({ userId, suggestedCompanyId, status: "PENDING" }); // approved by the company's owner
```

## Bad pattern

```typescript
const company = await this.companies.findByDomain(email.split("@")[1]);
await this.users.create({ email, companyId: company.id, status: "ACTIVE" }); // BAD: domain = membership
return sign({ sub: user.id });                                               // BAD: no status; pending = full access
if (user.status === "INACTIVE") hideMenu();                                  // BAD: UI-only status check
```
