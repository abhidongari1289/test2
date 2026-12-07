# Category 42: Never Log Secrets or PII, Even Truncated (CWE-532)

**Bindings:** `logRedaction`

Console output and application logs are read by more people than the one debugging right now: shared
screens, saved terminal scrollback, log aggregators, and anyone with devtools open.

## Rules

- Never log a token, API key, or credential, not even "just the first N characters." A truncated JWT still narrows a replay or brute-force search space, and a prefix is often enough to identify the full value in an adjacent system.
- Never log a full request, response, or user object "for debugging." It carries whatever PII that object holds today, and silently more the moment a new field is added. Log named, specific, non-sensitive fields instead.
- Stripping `console.*` in production builds (category 30) is necessary but not sufficient: lower environments (dev, UAT, staging) usually keep console output, and most real incidents are found there, in logs nobody expected to matter. Treat logging content as sensitive in every environment, not only production.
- Redact or omit security-relevant internal detail from logs: permission/role lists, SSO or session URLs with an embedded token, internal auth decisions. These help an attacker who already has log or console access escalate further, with no debugging value a named, redacted summary couldn't give instead.
- Apply the same rule server-side with a structured logger: maintain a redaction list (`password`, `token`, `authorization`, `secret`, and PII-shaped fields) applied before serialization, so individual call sites don't have to remember it.

- Use the shared logger only. Raw `console.log` / `print` usually skips redaction, and redaction misses formats nobody anticipated (`OTP: 123456`), so it is a safety net, not the control.
- A secret that was ever logged is compromised: remove the log line **and** rotate the value (custom file passwords, API keys), because old log entries still contain it.
- When fixing a logging finding, search the whole repo for the same variable names. Fixes that cover one file and miss its sibling services are common.

## Correct pattern

```typescript
console.log("SSO redirect", { provider, hasToken: Boolean(token) }); // presence, not the value
logger.info("auth check", { userId, permissionCount: permissions.length }); // no raw token or role list
```

## Bad pattern

```typescript
console.log("token prefix:", token.slice(0, 20));       // BAD: still a secret fragment
console.log("SSO url:", ssoUrlWithToken);                 // BAD: full token embedded in the logged URL
console.log("organisations:", JSON.stringify(user));       // BAD: whatever PII `user` carries, logged whole
```
