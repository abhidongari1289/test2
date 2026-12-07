# Category 19: Password Changes Reject Weak Passwords and Revoke Other Sessions (CWE-521, CWE-613)

**Bindings:** `passwordStrengthCheck`, `sessionRevoke`

## Rules

- Every path that sets a password (self-service change, first-time set, token reset, admin reset) MUST:
  1. Run the project's server-side strength / common-pattern check and reject on failure.
  2. On success, revoke every other session for that user (bump the token version).
- Client-side password hints are UX only. The server is the policy.
- Session revocation after a successful change MUST NOT fail the change itself — catch and log revocation errors.
- Setting a password without the current one (first-time set, forgot password) requires **proof of identity checked by the server**: a valid OTP or a single-use reset token bound to that account. Name, email, phone and an id from the request are not proof, and an OTP step that exists only in the UI is not a control.
- Allow a first-time set only while the account has no password. A password endpoint never changes account status (activate, unblock).

## Correct pattern

```typescript
const weakness = checkPasswordStrength(newPassword); // project helper
if (weakness) throw new BadRequestException(weakness);
await this.users.updatePassword(userId, await bcrypt.hash(newPassword, 12));
await this.sessions.revokeAllForUser(userId, "PASSWORD_CHANGED"); // project helper
```
