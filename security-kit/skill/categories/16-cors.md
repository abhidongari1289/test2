# Category 16: CORS Misconfiguration (`nestjs-header-cors-any`)

**Scanner rule ID:** `typescript.nestjs.security.audit.nestjs-header-cors-any`
**Severity:** Low

## Rules

- Never set CORS origin to `*` in production.
- Use an explicit allowlist of origins.
- When the allow-list env var is unset, fail closed (no CORS headers) instead of reflecting the request `Origin`. Reflecting any origin with `credentials: true` is `*` with cookies.
- Validate the origin list at startup: every entry is an exact `scheme://host[:port]`. Refuse to start on `*`, `null`, a regex, a wildcard subdomain or a suffix match (`endsWith("example.com")` also matches `evilexample.com`).
