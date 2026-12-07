# Category 39: Client-Side Authorization Is Not a Security Boundary (CWE-602, CWE-285, CWE-636)

**Bindings:** `adminAccessVerifier`, `roleKeyAllowList`, `serverEnforcedFlags`

Anything the frontend decides (show the export button, open the admin screen, allow copy-paste) can be changed in DevTools: edit `sessionStorage`, flip a flag, call the API directly. Client checks choose what to **show**. The same request sent directly (curl, DevTools, another client) must be checked and denied by the server.

## Rules

- Every action a client check hides (export, download, delete, admin screens, CMS access, org-restricted features) MUST also be enforced by the API behind it. Write the server check first; the UI check mirrors it (server-side rules and flags: category 36; record ownership: category 32).
- Check **exact** permission or role keys that come from the server (`hasPermission("DOCUMENT_EXPORT")`, `roleKey === "ORG_ADMIN"`). NEVER match role names by substring or a case-folded regex (`role.includes("admin")`, `/super|admin|manager|head/i`): role names change, and "Branch Head" or "Admin Assistant" pass.
- Roles, permissions and org keys read from `localStorage` / `sessionStorage` are user-editable. Use them for display only, never as the source of an access decision.
- NEVER grant access from a fallback or `catch` branch when the server permission check fails, times out or is still loading ("fail open"). A broken or slow endpoint denies; it doesn't widen access to "any broad permission".
- No "testing" or "fallback" grants in shipped code (`hasAdminAccessWithFallback`, `hasAccess || isTesting`). Delete them before merge, or gate them behind a server-verified, non-production-only check.
- A feature flag can only **remove** access, never **grant** it. `!FLAG || hasPermission` gives everyone the feature whenever the flag is off or unset, and bundlers fold a constant flag so the check disappears from the build. Write `FLAG && hasPermission`, or remove the flag once the feature ships.
- No special identities (`userId === -1`, a magic "superuser" role string) as a permission in the UI. Replace them with a named permission from the server, which verifies it against the real account (category 29).
- Security or compliance toggles that exist only as client config or a build-time env flag (copy-paste restrictions, screen-recording blocks, org allow-lists such as `*_ALLOWED_ORGS`) are visible to everyone and bypassed in DevTools. Fine as UX switches; any real restriction is enforced server-side per org.
- Never send the caller's identity from client storage (`userid` header, `userId` in a body) as if the server should trust it. The server takes identity from the verified token (category 29).
- Test: as a user without the permission, edit storage to add an admin role, make the permission endpoint fail, turn the flag off, and call each hidden API directly. The UI may change, but the API returns 403.

## Correct pattern

```typescript
// UI: exact, server-issued keys; the flag only narrows
const canExport = featureFlags.DOCUMENT_DOWNLOAD && permissions.has("DOCUMENT_EXPORT");

async function canOpenCmsAdmin(): Promise<boolean> {
  try {
    return await api.checkPermission("CMS_ADMIN");
  } catch {
    return false;                          // fail closed
  }
}

// API: the same rule, enforced where it matters
@Get("documents/:id/export")
@RequirePermission("DOCUMENT_EXPORT")
export(@Param("id") id: number, @Req() req) { /* ownership check, then export */ }
```

## Bad pattern

```typescript
const isAdmin = roles.some((r) => /super|admin|manager|chairman|head/i.test(r.name)); // BAD: substring match
const canExport = !env.FF_DOCUMENT_DOWNLOAD || hasPermission("EXPORT");            // BAD: flag off = everyone
const canOpen = user.isLeadCrm || user.id === -1;                                  // BAD: magic id
const roles = JSON.parse(sessionStorage.getItem("user")!).roles;                   // BAD: editable, then trusted

async function hasAdminAccessWithFallback(user) {
  try { return await checkServerPermission(user); }
  catch { return ["USER_MANAGEMENT", "SYSTEM_ADMIN", "FULL_ACCESS"].some((p) => user.permissions?.includes(p)); } // BAD: fails open
}
```
