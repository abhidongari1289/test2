# Category 28: Access and Refresh Tokens Must Not Be Interchangeable (CWE-613, CWE-287)

**Bindings:** `tokenTypeHelper`

If access and refresh tokens look the same (same claims, same secret), a stolen short-lived access token can be sent to the refresh endpoint and swapped for new tokens until the user logs out.

## Rules

- Every session token MUST carry its type: `typ: "access"` or `typ: "refresh"`. Set it at **every** issuer: login (all methods), SSO, OTP, 2FA, refresh, delegated or impersonation tokens.
- Refresh endpoints MUST reject `typ: "access"`. API guards MUST reject `typ: "refresh"` (a refresh token isn't a bearer token).
- Refresh endpoints verify with the refresh secret only. Don't fall back to the access secret.
- Non-session tokens (password-reset links, service-to-service calls) stay untyped or get their own `purpose`. Never accept them as session tokens.
- **Rollout without logging anyone out:** accept untyped (pre-change) tokens during a transition, then, after the longest refresh lifetime, refuse them with a flag (for example `JWT_REQUIRE_TYPED_REFRESH=true`).
- Before enforcing, confirm the client never stores an access token in the refresh slot.
- Password-reset tokens carry a dedicated purpose (`typ: "pwd_reset"`) and audience, are signed with a separate secret, and the reset endpoint rejects every other token: an access token must never reset a password. Also check the single-use reset key stored for that user, and clear it on use.
- Send the refresh token in **one** place only: the refresh request body or an httpOnly cookie. Not also in `Authorization`, `X-Refresh-Token` or similar headers, and don't send the access token (`X-Access-Token`) alongside it. Every extra copy is another place it gets logged.
- Test: an access token sent to refresh gets 403, a refresh token on an API gets 401, a real refresh gets 200 with a new typed token, and a legacy untyped token still works during the transition.

## Correct pattern

```typescript
const access = jwt.sign({ ...claims, typ: "access" }, ACCESS_SECRET, { expiresIn: "30m" });
const refresh = jwt.sign({ ...claims, typ: "refresh" }, REFRESH_SECRET, { expiresIn: "7d" });

// refresh endpoint
const p = jwt.verify(token, REFRESH_SECRET);
if (p.typ !== "refresh" && (p.typ || process.env.JWT_REQUIRE_TYPED_REFRESH === "true")) throw new ForbiddenException();

// API guard
if (decoded.typ === "refresh") throw new UnauthorizedException();
```

## Bad pattern

```typescript
const access = jwt.sign(payload, SECRET);
const refresh = jwt.sign(payload, SECRET, { expiresIn: "7d" }); // BAD: identical shape and secret
const p = jwt.verify(anyToken, SECRET);                        // BAD: refresh accepts an access token
```
