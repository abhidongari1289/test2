# Control 29: Add CAPTCHA (bot protection on public and credential endpoints)

**DPDP:** DPDP Rules 2025 r.6(1)(g) — general clause; CAPTCHA is an engineering interpretation (client sheet: "Prevents bot attacks").
**Type:** Feature (frontend + backend)
**Bindings:** `captchaProvider`, `captchaVerifier` (server guard/middleware), `captchaWidget`, `captchaPolicy`, `rateLimiter`
**Related controls:** 12 Rate limiting, 14 Failed-login logging, 20 DPO details (grievance form)

## Requirement

What the law asks: technical measures that make security safeguards effective (r.6(1)(g)).
What the control means in the app: automated clients cannot brute-force logins, spam OTPs, enumerate users or
flood public forms. A human-verification challenge is required on those endpoints and verified on the server.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Provider — reCAPTCHA v2/v3, hCaptcha, Cloudflare Turnstile, or self-hosted. Default: Turnstile or hCaptcha (privacy-friendlier); self-hosted if client networks block third parties.
- Endpoints in scope — Default: password login, OTP send/verify, sign-up, forgot/reset password, public contact/grievance forms. SSO logins excluded (the IdP protects them).
- Always-on vs risk-based (after N failures) — Default: always-on for OTP send and public forms; after 3 failures for password login, if the provider supports it.
- Per-tenant opt-out — only if a business need exists; the default stays ON (fail closed).

## Rules

- Verification happens on the server for every protected request; the frontend widget alone protects nothing. — why: bots call the API directly.
- The server verifies the token with the provider's verify API using the secret key, checks success, hostname/action, and score threshold (v3), and rejects reused or expired tokens. — why: tokens can be replayed or harvested from another site.
- Fail closed: if config lookup or the provider fails, require CAPTCHA / reject, and log it. — why: an outage must not open the door.
- The secret key is server-side only (control 26); only the site key goes to the frontend.
- Enforcement is decided by server policy (`captchaPolicy`), never by a client flag or header. — why: a client-controlled "captcha off" is a bypass.
- Any kill switch is environment-level, audited, and off in production by default.
- CAPTCHA complements, not replaces, rate limiting and account lockout (controls 12 and 14).
- Errors are generic ("verification failed") and do not reveal whether the account exists (security-rules 22).
- Provide an accessible option (audio or invisible/managed challenge).

## Implementation steps

1. List the endpoints in scope and how auth requests reach the server.
2. Settle the decisions; get provider keys into the secret store.
3. Implement `captchaVerifier` as one reusable guard/middleware; apply it to every in-scope endpoint.
4. Implement `captchaPolicy` (which methods/tenants require it), failing closed.
5. Add `captchaWidget` to the matching forms; send the token with the request; reset the widget on failure.
6. Write the tests under Verify.

## Correct pattern

```typescript
// server: one guard, policy-driven, fail closed
@UseGuards(CaptchaGuard)           // reads policy for this method; verifies token server-side
@Post("auth/otp/send")
sendOtp(@Body() dto: SendOtpDto) { ... }

async verify(token: string, ip: string) {
  const r = await provider.siteverify({ secret: env.CAPTCHA_SECRET, response: token, remoteip: ip });
  if (!r.success || r.hostname !== expectedHost) throw new UnauthorizedException("Verification failed");
}
```

## Bad pattern

```typescript
if (req.headers["x-skip-captcha"] === "true") return next();   // BAD: client-controlled bypass
if (!body.captchaToken) return next();                          // BAD: missing token treated as pass
catch (e) { return true; }                                      // BAD: provider error fails open
```

## Verify

- [ ] Each in-scope endpoint returns 401/400 with no token, an invalid token, and a reused token.
- [ ] Provider/config failure → request rejected (fail closed) and logged.
- [ ] No client flag/header can disable the check.
- [ ] Secret key absent from frontend bundle.
- [ ] Widget shown on every in-scope form, including on mobile and in the client's network.

## Evidence for audit

- Endpoint list with CAPTCHA status (policy export).
- Test run for the cases above.
- Screenshots of the challenge on login, OTP and public forms.
