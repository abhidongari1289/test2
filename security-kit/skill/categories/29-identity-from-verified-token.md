# Category 29: Identity Comes Only from the Verified Token (CWE-639, CWE-345, CWE-269)

**Bindings:** `identityHeader`, `delegatedTokenIssuer`

Who is calling must come from the verified token, never from something the client sends. This covers delegated tokens ("open the customer portal as their account manager") and backends that trust a header set by the gateway.

## Rules

- NEVER take the caller's user id from the request body, query or a client-sendable header (`body.userId`, `?userId=`, `userid:`). Read it from the verified token.
- The gateway MUST overwrite identity headers (`userid`, `x-user-*`) on every request, deleting any client-sent value first, including on public routes. Otherwise, wherever the gateway doesn't set the header, the service sees the client's value.
- If a backend trusts the gateway (no own auth), it MUST be unreachable except through the gateway (network rule). Code that only decodes a token (`decode`, base64) instead of verifying it is safe only behind that rule. Prefer `verify`.
- Better than a plain identity header: have the gateway forward a **signed** identity (the verified JWT itself, or a short-lived token / HMAC-signed header issued by the gateway) and have each service verify it. A plain `userid` header is trusted only as long as the network rule holds.
- Endpoints that **mint** a delegated or elevated token (impersonation, "open portal as", admin-to-customer hand-off):
  - take the caller from the verified token;
  - accept only the expected caller type (for example admin-app tokens, not portal tokens);
  - check the business rule (for example "is the account manager of this company");
  - never accept a token of the type they mint (no chaining).
  - Special "superuser" ids are honoured only when the **token's** user is that superuser.
- Delegated tokens MUST be revocable like normal ones: carry the delegating user's token version (so their logout or role change ends it), and **recheck the business rule on refresh**, not only at mint time.
- Exemptions in role guards for a delegated role ("skip ACL if roleKey === X") turn one minting bug into full access. Limit delegated tokens to their own allow-list instead.
- Frontend: don't send the caller's identity from client storage (`userid` header, `userId` in bodies). Remove the header from the HTTP client once the server reads identity from the token, so nothing comes to depend on it again.

## Correct pattern

```typescript
@Post("delegate-token")
mint(@Req() req, @Body() body: { companyId: number }) {
  const caller = jwt.verify(bearer(req), ADMIN_SECRET);          // identity from the token
  if (caller.portal || caller.roleKey === "DELEGATED") throw new ForbiddenException();
  return this.svc.mint(caller.userDetails.userId, body.companyId); // svc checks "is account manager"
}
// refresh of a delegated token: recheck the rule
if (company.accountManagerId !== userId) throw new UnauthorizedException("Access ended");
```

## Bad pattern

```typescript
mint(@Body() body: { userId: number; companyId: number }) {
  return this.svc.mint(body.userId, body.companyId); // BAD: caller chooses who they are (userId: -1 = superuser)
}
if (request.user) headers.userid = request.user.id;  // BAD: client userid passes through on public routes
```
