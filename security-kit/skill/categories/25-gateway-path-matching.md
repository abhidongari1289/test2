# Category 25: Gateway Auth/Role Decisions on the Raw Path (CWE-863, CWE-22)

**Bindings:** `pathGuard`, `publicRouteList`

A gateway that decides "public?" or "role needed?" from one string and forwards a different one can be bypassed with no token at all.

## Rules

- Auth and role guards MUST decide on the **same normalised path** the proxy forwards. Compute it once (decode, strip the query string) and pass it to every guard and to the proxy.
- Reject any path with a `.` or `..` segment (plain or `%2e`-encoded) or a backslash **before** any guard runs, with a 400. HTTP clients and URL parsers (`new URL`, axios, fetch) resolve dot segments, so `/<public-word>/../<admin-route>` reaches the admin route after passing a "public" check. Encoded slashes inside a value (`%2F`) are not separators and may stay.
- NEVER match public routes or role-check exemptions with `path.includes("word")`. Use an exact list or anchored prefixes (`path === "/login"`, `path.startsWith("/auth/sso/")`). A substring rule makes every route containing that word public, including admin routes added later.
- NEVER check exemptions against a URL that still has its query string. `?x=claim` must not turn a role-protected route into an exempt one.
- When you remove or tighten an exemption, list every call site that relied on it first: query strings built at runtime (`URLSearchParams`, axios `params`) count. Body fields (`formData.append`) don't.
- Add a test per rule: a traversal path gets 400, an exempt word in the query string still needs the role, and a real exempt path still passes.
- **Role granularity.** A role check keyed on only the first path segment (`policy` + `PUT`) grants every `PUT /policy/...`, including admin routes. Grant the narrowest routes a role really needs, and review broad grants that were given to a low-privilege role (for example a customer role) "to make one screen work".
- When a test fails with 400 or 401, check **which layer** answered (the gateway's own message, or the service's error) before counting it as a block. A service error means the request got through.

## Correct pattern

```typescript
// middleware, runs before every guard
export const isTraversalPath = (rawUrl: string) => {
  const p = rawUrl.split("?")[0];
  if (p.includes("\\")) return true;
  return p.split("/").some((seg) => {
    let d = seg;
    try { d = decodeURIComponent(seg); } catch { /* malformed: not a dot segment */ }
    return d === "." || d === ".." || d.includes("\\");
  });
};

// guard
const path = request.path.replace(`/${prefix}/${service}`, ""); // no query string
const isPublic = PUBLIC_ROUTES.has(path) || PUBLIC_PREFIXES.some((p) => path.startsWith(p));
```

## Bad pattern

```typescript
const path = request.url.replace(`/${prefix}/${service}`, ""); // BAD: keeps ?query
if (path.includes("claim") || path.includes("/tpa-config")) return true; // BAD: substring
const target = `${serviceUrl}${request.url}`; // BAD: guards saw the raw path; axios resolves "../"
```
