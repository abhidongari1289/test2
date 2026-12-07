# Category 10: Hardcoded JWT Secret (`hardcoded-jwt-secret`)

**Scanner rule ID:** `javascript.jsonwebtoken.security.jwt-hardcode.hardcoded-jwt-secret`
**Severity:** Medium

## Rules

- NEVER hardcode JWT secrets, signing keys, or API keys in source code.
- Always read secrets from environment variables: `process.env.JWT_SECRET`.
- For tests, use `process.env.TEST_JWT_SECRET` with a fallback, never a hardcoded string.
- NEVER add a literal fallback: `process.env.JWT_SECRET || "secret"` and `?? "default_jwt_secret"` turn a missing env var into a known, public secret. Fail at startup instead.
- The same goes for built-in credentials on debug tools (for example Swagger basic auth `admin` / `password123`): read them from env, or keep the tool off (see category 26).
- When one service signs and others verify, the secret must be identical in every one of them in an environment, and different per environment. Keep an inventory of every sign and verify site, including middleware such as PII or rate-limit helpers that verify the token themselves.
- No real credentials in SQL seeds, migrations, fixtures or sample configs (partner usernames, passwords, API keys, client secrets, cookies). Commit placeholders and load real values from a secrets manager at deploy time.
- A DB connection config with a literal host or password fallback is the same bug as a JWT fallback. Fail at startup when the value is missing.
- When a secret has been committed, treat it as leaked: rotate it first, then purge history (`git filter-repo`). Purging without rotating does nothing for clones and images that already have it.
- Keep `.git` out of build images (`.dockerignore`), so secrets that exist only in history don't ship.
- Run secret scanning in a pre-commit hook and in CI (gitleaks, trufflehog, GitHub secret scanning with push protection) and fail the pipeline on a finding. Keep real keys only in the deploy secret store.

## Correct pattern

```typescript
const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET is not set"); // fail fast at startup
```

## Bad pattern

```typescript
jwt.verify(token, process.env.JWT_SECRET || "r97lUhAaTL"); // BAD: literal fallback = public secret
```
