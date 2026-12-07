# Category 37: OTPs and One-Time Secrets Are Random, Short-Lived and Never Logged (CWE-330, CWE-532, CWE-307)

**Bindings:** `otpService`, `rateLimitKey`

A login OTP, reset code or generated file password is a credential for a few minutes. If it's predictable, printed to the logs or guessable without limit, anyone with log access or a script logs in as the user.

## Rules

- Generate OTPs, reset codes and generated passwords with a **CSPRNG**: `crypto.randomInt(0, 1_000_000)` / `crypto.randomBytes` in Node, `secrets` in Python. NEVER `Math.random()` or `random`.
- NEVER log an OTP, reset token, generated or default file password, or the personal data used to build one (name, DOB, phone). Not in `console.log`, not "temporarily", not at debug level. Log the event and the field names only. `console.log` often bypasses the logger's redaction, so remove it rather than relying on redaction.
- Store OTPs **hashed** (or in a short-TTL store), bind each to the user and purpose (login, reset, phone change), and make it **single-use**: delete or mark it used on success.
- Expire OTPs quickly (a few minutes) and cap verify attempts per OTP (e.g. 5), then invalidate it.
- Rate-limit send and verify per account and per identifier, not only per client. Key IP-based limits on the address set by **your own proxy**, never a raw client `X-Forwarded-For` or an `x-api-key` the caller can rotate. Configure the trusted-proxy hop count explicitly.
- Account lockout or step-up (CAPTCHA) after repeated failures is on by default, not behind a flag that ships off.
- No hardcoded fallback passwords for protected files or archives: if a password can't be built, fail the download instead of using a default.
- Responses for send/verify don't reveal whether the account exists (category 22).
- Generated passwords for files, archives or temporary accounts follow category 40 (random, never built from personal data, no fallback value).
- Never persist an OTP, reset link or temporary password in stored email or notification records (sent-mail history, notification tables, outbox rows, provider logs you keep). Store the event with the value redacted; the code exists only hashed in the OTP store.
- Treat API keys and reset tokens the same way: store only a hash, show the value once at creation, expire them, and make reset tokens single-use.
- Test: grep the code and the logs for OTP values after a login; request 20 OTP verifies with wrong codes and confirm the OTP stops working; send `X-Forwarded-For` with a new value on each request and confirm the limit still applies.

## Correct pattern

```typescript
import { randomInt, createHash } from "node:crypto";

const otp = randomInt(0, 1_000_000).toString().padStart(6, "0");
await this.store.set(`otp:login:${userId}`, { hash: sha256(otp), tries: 0 }, { ttlSeconds: 300 });
await this.sms.send(phone, otp);
this.logger.info({ userId, event: "otp_sent" }); // no value logged

// verify: compare hash, increment tries, delete on success or after 5 failures
```

## Bad pattern

```typescript
const otp = Math.floor(100000 + Math.random() * 900000); // BAD: predictable
console.log(`OTP for ${email}: ${otp}`);                  // BAD: live credential in the logs
const key = req.headers["x-forwarded-for"];               // BAD: caller picks the rate-limit key
const pwd = buildPassword(user) ?? "Default@123";         // BAD: known fallback password
```
