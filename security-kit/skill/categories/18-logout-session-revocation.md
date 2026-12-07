# Category 18: Logout Must Revoke the Session Server-Side (CWE-613)

**Bindings:** `logoutCall`, `sessionStore`

## Rules

- Every logout entry point (menu, profile page, admin portal, idle timeout, forced logout) MUST call the server logout endpoint before clearing client storage.
- NEVER implement logout as only `sessionStorage.clear()` / `localStorage.clear()` / cookie deletion — a stateless JWT stays valid until it expires.
- Tokens MUST be revocable: embed a session id and a per-user token version in the JWT, and have the auth guard reject tokens whose session is gone or whose version is stale.
- Token refresh MUST carry every revocation claim (session id, token version, scope) into the new token. Dropping one silently re-opens the hole on the next refresh.
- If user ids come from more than one table (e.g. employees vs admins), scope every session / token-version lookup by account type so ids cannot collide.
- The logout endpoint revokes only the user in the **verified token**. Without a valid token it's a no-op. Never take the user id from a header or body, or anyone can log out (and keep locking out) any user by id.
- Roles and status in a token are a snapshot. When a user's role is removed, their account is deactivated or their company access is revoked, bump their token version so tokens carrying the old role stop working at once. Refresh re-reads role and status from the database instead of copying the old claims forward.
- Key sessions, refresh tokens, socket principals, unread counters and caches by (user type, user id), never by email alone. Take the user type from the verified token, never from the latest session row (real-time channels: category 44).
- Check user **and** company status on every request in one central filter, not only at login (category 45). Revoking tokens without that check still lets the current token run until it expires.
- Revocation reaches **every** system that holds access: external accounts (file-transfer, SSO apps, partner portals), shared or pre-signed links, API keys and scheduled jobs acting for the user. For each one, define the revoke call made on deactivation, password reset, role removal and contract or entitlement end.
- Run a daily reconciliation job that compares who has access in each external system with who should have it, revokes the difference and logs it (category 46).

## Correct pattern

```typescript
async function logout() {
  try {
    await api.post(LOGOUT_URL); // server revokes the session
  } finally {
    sessionStorage.clear();
  }
}
```

## Bad pattern

```typescript
function logout() {
  sessionStorage.clear(); // BAD: token still works against the API
  navigate("/login");
}
```
