# Category 49: Security Fixes Are Proven by Tests, Re-Audited and Paired with Data Clean-Up (CWE-1357, CWE-1068)

**Bindings:** `attackSuite`, `endpointAccessTest`

A security fix is reviewed for the bug it targets and nothing else. It can open a new hole next to the old one, a later merge can quietly undo it, and accounts or records created under the old rule keep their old access. Fixes that aren't backed by tests come back.

## Rules

- **Default-deny, proven by a build test.** An automated test lists every route (controllers, gateway route tables, socket handlers) and fails when one has no explicit access rule: public with a reason (category 26), or a named permission / role. "Any authenticated user" counts as no rule unless it is on a reviewed list.
- **API-to-permission matrix.** Keep a generated table of every endpoint and the permission it requires, and test it: a user with no role should reach almost nothing (category 26).
- **Attack suite in CI.** Every security fix adds at least one negative test that reproduces the attack (curl / API test). The suite runs on every merge to the main branches and covers, at minimum:
  - IDOR: user A reads, updates and downloads user B's and another tenant's records (category 32);
  - wrong user type / wrong portal token on each API group (category 27);
  - illegal workflow transitions and repeated approvals (category 36);
  - pending, deactivated and suspended accounts calling normal APIs (category 45);
  - missing token, expired token, refresh token used as access token (category 28).
- **Review each fix round for regressions.** A second person checks what else the change touched: new routes, removed guards or flags, changed skip lists, merged-away off-switches. Re-run the full attack suite after merges that touch auth.
- **Migrate existing data with the fix.** When a rule tightens, find the rows created under the old rule (users who joined without approval, records without an owner, grants without a check) and fix them in the same release: reset to pending, revoke, or flag for review. A code-only fix leaves every earlier abuse in place.
- **Re-audit after each round.** After a batch of fixes, re-test the original findings and run an adversarial sweep across the whole API, not just the changed files. Track each finding until a test proves it closed.
- Keep a list of open security findings with owner and status next to the code (issue tracker), and link each test to its finding.
- Test: remove a guard from one endpoint on a branch, and check that the build test or the attack suite fails.

## Correct pattern

```typescript
// build test: every route declares an access rule
it("every route has an access rule", () => {
  const missing = listRoutes(app).filter(
    (r) => !r.metadata.isPublic && !r.metadata.permission && !r.metadata.roles,
  );
  expect(missing.map((r) => `${r.method} ${r.path}`)).toEqual([]);
});

// attack suite: one negative test per fix
it("customer token cannot read another company's document", async () => {
  await request(app).get(`/documents/${otherCompanyDocId}`).set(auth(customerA)).expect(404);
});
```

## Bad pattern

```typescript
// BAD: global rule only; a new controller without a decorator is open to every logged-in user
app.useGlobalGuards(new AuthenticatedGuard());

// BAD: fix merged with no test; next refactor re-opens it, and users who joined before the fix keep access
```
