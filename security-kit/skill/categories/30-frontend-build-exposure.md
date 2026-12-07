# Category 30: What the Browser Bundle and Storage Expose (CWE-200, CWE-312, CWE-598)

**Bindings:** `endpointMaps`, `envConfig`, `sessionStore`

Everything in a frontend bundle is public. Build settings, env wiring and token storage decide how much an attacker learns or can steal from the browser.

## Rules

- **Minify production builds.** Don't set `minify: false`. If you need readable stack traces, use `sourcemap: "hidden"` and keep the maps in your error tracker. Never publish `.map` files.
- **Strip `console.*` / `debugger` based on the build command** (`command === "build"`), not `NODE_ENV === "production"`. CI often sets `NODE_ENV=uat` or `staging`, which silently skips the strip, and `console.log(response)` then prints PII in DevTools.
- **Read only the env vars a module needs.** Don't spread the whole `import.meta.env` / `process.env` into a config object: the bundler then inlines every `VITE_*` / `NEXT_PUBLIC_*` value, including other apps' service URLs.
- **Never put a secret in a client env var** (CMS tokens, API keys with write access). A public-by-design key (maps, analytics) must be restricted in its provider console by HTTP referrer and API.
- **One app's bundle carries only its own API map.** Split endpoint constants per app (see category 27). Endpoints referenced by name in config strings (`"#endPoints.x"`) need an app-registered map, because a type checker can't see them and a missing key fails silently at runtime.
- **Enforce a Content-Security-Policy.** Report-only with no report URL protects nothing. Collect reports, then enforce. Confirm the header is actually attached at the CDN / proxy.
- **Lazy-load routes.** A single multi-MB bundle ships every screen's code, including admin-only screens, to every user. Don't hide the warning by raising `chunkSizeWarningLimit`.
- **Token storage:**
  - Keep long-lived tokens out of `localStorage` (prefer memory or httpOnly cookies).
  - Admin / CMS hand-off tokens follow the same rules: not in `localStorage`, not logged, not in a URL.
  - Give each app its own storage key (`appA:user`, `appB:user`) so apps on one origin don't overwrite each other's session.
- **Never put a token in a URL** (`?token=`, `?ssoToken=`), including redirects to a sibling app (admin app to customer portal, app to CMS admin): it lands in history, logs and the Referer header. Hand off with a short-lived one-time code exchanged by POST.
- **Don't scan storage for generic token keys** (`token`, `authToken`, `jwtToken`) to find a session. Read only your app's own key; anything else may belong to another app or be planted.
- **Never log tokens, token fragments or URLs that carry them** (category 42).
- **No hardcoded fallback hosts** for env-sourced URLs; fail the build when a required one is missing (category 41).
- **Strip comments and internal details from builds**: internal IPs and hostnames, design notes, TODOs naming systems. Minification removes most comments; check the output for private addresses (`10.`, `172.16.`, `192.168.`).
- **Clear transient personal data** kept in storage for a multi-step flow when the flow ends (category 43).

## Correct pattern

```typescript
// vite.config.ts
export default defineConfig(({ command }) => ({
  build: { sourcemap: "hidden" },
  esbuild: { drop: command === "build" ? ["console", "debugger"] : [] },
}));

// config: name what you need
export const env = { apiUrl: import.meta.env.VITE_API_URL };
```

## Bad pattern

```typescript
build: { minify: false, chunkSizeWarningLimit: 5000 },                      // BAD: readable source, warning hidden
esbuild: { drop: process.env.NODE_ENV === "production" ? ["console"] : [] }, // BAD: skipped when NODE_ENV=uat
export const env = { ...import.meta.env };                                   // BAD: inlines every VITE_* value
window.open(`${portal}/home?token=${accessToken}`);                          // BAD: token in URL
```
