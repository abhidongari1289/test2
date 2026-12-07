# Category 22: No User Enumeration (CWE-204)

## Rules

- Forgot-password, OTP-send, sign-up, and any "look up account by identifier" endpoint MUST return the identical status code and message whether or not the account exists or is deactivated.
- NEVER return "User not found" / "Employee not found" from these endpoints, and NEVER echo a masked email or phone — its presence alone reveals the account exists.
- Login failures return one generic message ("Invalid credentials") for both unknown user and wrong password.
- Malformed input (e.g. an invalid phone format) may still be rejected distinctly — that is validation, not enumeration.
- Login returns the same status for an unknown account and a wrong password (not 404 for one and 401/403 for the other).
- Admin, test and diagnostic endpoints (an SSO test that takes an email, a "check user" tool) don't echo whether an account exists or its name and ids, and are admin-only.
- Make these responses take the **same time** for known and unknown accounts: do the same work (hash a dummy password, queue a no-op send) or answer after the work is queued, so timing doesn't reveal the account.
- Rate-limit every unauthenticated identity endpoint (send code, verify code, forgot password, sign-up, account lookup) per identifier and per client (category 37).

## Correct pattern

```typescript
const user = await this.users.findByEmail(email);
if (user?.active) await this.mailer.sendReset(user);
return { message: "If an account exists, a reset link has been sent." };
```
