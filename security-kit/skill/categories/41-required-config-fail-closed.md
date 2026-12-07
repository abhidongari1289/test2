# Category 41: Required Configuration Must Fail Closed (CWE-1188, CWE-15)

**Bindings:** `requiredEnvAssertion`

A missing required setting should stop the app, not quietly steer it somewhere else. A wrong-but-running
service is more dangerous than an obvious crash, because it keeps sending live traffic to the wrong place.

## Rules

- A required URL, host, or endpoint read from environment config must never silently fall back to a hardcoded literal (a teammate's dev gateway, a staging host, any environment other than the one actually running). If the variable is unset, fail the build or throw at startup.
- Distinguish "optional, has a sane default" from "required, must be explicit per environment." Anything that decides *where data goes* (service base URLs, API hosts) is required: assert it, never default it.
- Validate required config once, in one place, at startup or build time, not scattered as `?? "https://..."` at each call site. One missed call site is one leak.
- CI/CD must fail the pipeline when a required environment variable is missing for that target environment, rather than letting the build succeed and surface the gap only once a UAT or production instance is already serving traffic.
- Bearer tokens, session cookies, and other credentials follow whatever base URL the client resolves to. A silent fallback to the wrong host is a credential-exfiltration bug, not just a broken feature.
- Check which configuration profile each environment **actually runs** (e.g. `SPRING_PROFILES_ACTIVE`, `NODE_ENV`, `APP_ENV`), and fail startup in a deployed environment when it's a dev or test profile. Make defaults safe regardless of profile, so a deployment that ends up on the dev profile still has debug tools, SQL logging and destructive commands off (category 26).

## Correct pattern

```typescript
function requireEnv(name: string): string {
  const v = process.env[name] ?? import.meta.env[name];
  if (!v) throw new Error(`${name} is not set: refusing to start with an unknown endpoint`);
  return v;
}

export const externalIntegrationApiUrl = requireEnv("VITE_EXTERNAL_INTEGRATION_API_URL");
```

## Bad pattern

```typescript
// BAD: silently sends bearer tokens to someone else's environment when the var is unset
export const apiUrl =
  import.meta.env.VITE_EXTERNAL_INTEGRATION_API_URL ?? "https://gatewayservice.example-internal.com/api";
```
