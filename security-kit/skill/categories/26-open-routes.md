# Category 26: Nothing Open by Accident (CWE-306, CWE-284)

**Bindings:** `publicRouteList`, `featureFlags`

Unauthenticated routes pile up: admin screens exempted "temporarily", registry endpoints, debug and docs pages, health checks. Each is an entry point that needs no credentials.

## Rules

- Every route MUST require a token unless it is on an explicit, reviewed public list. Each public entry needs a reason (login, OTP, SSO callback, public form).
- Admin / configuration APIs (credentials, secrets, integration configs, DB schema, feature config) are NEVER public, even if "only the admin UI calls them". The UI sends a token anyway, so requiring one breaks nothing.
- A token is not enough for admin APIs: they also need an **admin role / permission** check. "Logged in" must never mean "may change integration credentials". Role-check exemptions for admin paths are the same bug as making them public.
- API docs (Swagger / OpenAPI JSON / YAML) are off unless an env flag turns them on. A missing flag means off. Unmounted routes must 404, with no login prompt. When they're on, protect the JSON and YAML too, not only the HTML page; basic auth on `/api/docs` alone leaves `/api/docs-json` open. No built-in docs passwords (category 10).
- Gateway routes added for one feature (a CMS proxy, a config reader, a file proxy) need the same guards as the general proxy. Audit every route declaration for a missing guard. A whole-service proxy (`/cms/*`) also exposes that service's admin UI unless you limit it to the paths you need.
- Every list of "routes that skip auth" or "routes that skip the role check" is a security control. Review it whenever a route is added, and when a feature that justified an entry is removed.
- Internal infrastructure endpoints (service registry register/unregister, cache flush, job triggers) must not be reachable through the public gateway. Block them by name in the gateway; services call them on internal addresses.
- Health checks: expose one on the gateway or load balancer if needed. Per-service health through the public gateway leaks topology and isn't needed.
- A route kept open by an owner decision is documented as an accepted risk (what it allows, why it's kept, how to close it later). It isn't silently left in place.
- Creating users and assigning roles is admin-only, and the role assigned never comes straight from the body: check that the caller may grant that role in that company.
- Shared reference data (look-up / master tables, status keys, global settings) may be readable by users but is writable only with an admin privilege. Workflows compare against these values, so one bad write corrupts every tenant.
- Identity-provider and auth configuration (SSO settings, OAuth clients, password policy) and their test endpoints are admin-only, reads included.
- Dev and debug routes (force-logout, seeders, test mailers) aren't mounted in deployed builds. Gate them on an explicit default-off flag, not on `NODE_ENV !== "production"`, which is true whenever an image is built with a dev default.
- CMS and plugin routes marked `auth: false` (Strapi, headless CMS initializers, seed or migration helpers) that change content are admin APIs. Run them from a deploy script, or require an internal service token or admin auth, and don't expose them through a public whole-service proxy.
- **Default-deny:** the global rule is "deny unless a rule matches", not "any authenticated request". Every endpoint declares its access rule (public with a reason, or a named permission), and a build test fails when one doesn't (category 49).
- Map **every** internal API to a specific permission, not only admin APIs. "Is an employee" or "is logged in" is not a permission; a new user with no role should reach almost nothing.
- System-to-system APIs (integrations, webhooks from partners, internal jobs) get their own authentication enforced by a filter (API key per client, HMAC signature or mTLS), separate from user tokens. A Swagger tag or comment saying "API-key protected" is not a control. Add a test proving a user token, including an admin's, is refused.
- Role management can't be used to escalate: a user can't edit their own roles or permissions, can grant only permissions they hold themselves, and can't approve their own change. Grants of admin-level roles need a second approver (maker-checker) and an audit entry (category 46).
- Remove endpoints nothing calls. Compare the API inventory with the frontend and other services regularly, and delete what isn't used instead of leaving it unguarded. Old versions of an API are removed when the new one ships.
- SQL / query logging, ORM auto-sync (`synchronize: true`) and destructive migration commands (`flyway clean`, `migrate:fresh`, `schema:drop`, `db:reset`) are off unless an explicit flag turns them on, and are refused in deployed environments.
- Test each closure: no token gets 401/404, a valid token still works, and the UI still works.

## Correct pattern

```typescript
const PUBLIC_ROUTES = new Set(["/login", "/refresh-token", "/health"]); // reviewed, each with a reason
const BLOCKED_SERVICES = new Set(["service-registry"]);                 // internal only

export const setupSwagger = (app) => {
  if (String(process.env.ENABLE_SWAGGER ?? "").trim().toLowerCase() !== "true") return; // off by default
  SwaggerModule.setup("api/docs", app, document);
};
```

## Bad pattern

```typescript
if (path.includes("/integration-config")) return true; // BAD: admin API exempted, no token needed
@Post("register") registerService(@Body() s) { ... }    // BAD: unguarded, unused, writable by anyone
SwaggerModule.setup("api/docs", app, document);          // BAD: always on, in every environment
```
