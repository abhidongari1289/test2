# Category 38: OAuth Connect and SSO Flows Bind State to the Caller (CWE-352, CWE-287)

**Bindings:** `oauthStateStore`

"Connect your account" and "Sign in with X" flows hand the server a code or token from a third party. If the flow doesn't prove who started it, for which tenant, and where it returns to, an attacker can bind their own third-party account to someone else's company, or log in as a user whose email they control at the identity provider.

## Rules

- Starting a connect flow (Zoho, Google, Microsoft, Slack, a CRM) requires an authenticated caller with the role to manage integrations for **their own** company. The company comes from the token, never from a `companyId` query parameter.
- Generate an unguessable `state` per attempt, store it server-side with the caller's user id, company id and expiry, and on callback **require** it to match, then delete it. Reject callbacks with a missing, unknown, expired or reused state. Add PKCE where the provider supports it.
- Return/redirect URLs (`redirect_uri`, `frontendOrigin`, `returnTo`) come from a fixed allow-list. Never redirect to a value taken from the request.
- SSO login: pin the expected tenant / issuer for each customer. Don't fall back to a multi-tenant endpoint (`common`, `organizations`) that accepts any directory.
- Match users on the provider's **immutable** id (`sub`, `oid`) plus issuer, not on a mutable attribute like `mail` or display name that a tenant admin can set to any value.
- Never put access, refresh or ID tokens in a URL (query string or fragment passed to your own pages). Exchange the code server-side and set the session the normal way.
- Store third-party tokens encrypted, scoped to the company that connected them. Reads that use them (roster sync, contacts) check the caller's company matches.
- Test endpoints for SSO / OAuth config are admin-only and follow the outbound rules in category 34.
- When SSO is enabled for a company or user, **disable every other login path** for them: password login, password reset, OTP login and old API tokens. Otherwise the password path skips the identity provider's MFA and account removal.
- Validate every ID-token claim on the server: signature against the provider's published keys, `iss`, `aud` (your client id), `exp` / `iat`, the `nonce` you sent (stored with the `state`), and `email_verified === true` before using the email for anything.
- Test: start a connect flow for another company's id, replay a callback with a stale or missing state, and change `frontendOrigin` to an outside host. All are rejected.

## Correct pattern

```typescript
@Get("integrations/:provider/auth-url")
async authUrl(@Param("provider") provider: string, @Req() req) {
  assertRole(req.user, "INTEGRATION_ADMIN");
  const state = randomBytes(32).toString("base64url");
  await this.states.save(state, { userId: req.user.id, companyId: req.user.companyId }, { ttlSeconds: 600 });
  return buildAuthorizeUrl(provider, { state, redirectUri: REDIRECTS[provider] }); // fixed redirect
}

@Get("integrations/:provider/callback")
async callback(@Query("state") state: string, @Query("code") code: string) {
  const ctx = await this.states.take(state);           // single use
  if (!ctx) throw new BadRequestException("Invalid state");
  await this.tokens.saveFor(ctx.companyId, await exchange(code));
}
```

## Bad pattern

```typescript
@Public() @Get("auth-url")
authUrl(@Query("companyId") companyId: number, @Query("frontendOrigin") origin: string) {
  return buildAuthorizeUrl({ state: String(companyId), redirectUri: origin }); // BAD: unauthenticated, guessable state, open redirect
}
const user = await this.users.findByEmail(idToken.mail); // BAD: mutable attribute, any tenant
res.redirect(`${origin}/sso?token=${accessToken}`);      // BAD: token in the URL
```
