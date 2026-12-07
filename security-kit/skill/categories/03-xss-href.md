# Category 3: XSS — Variable in `href` (`var-in-href`)

**Scanner rule ID:** `generic.html-templates.security.var-in-href.var-in-href`
**Severity:** Medium

## What the scanner flags

Template variables (e.g., `{{variable}}`, `${variable}`) used directly in `href` attributes in HTML templates, which can lead to `javascript:` scheme injection.

## Rules

- ALWAYS validate URL scheme before using in `href`. Only allow `https://`, `http://`, `/`, `#`.
- Block `javascript:`, `data:`, `vbscript:` schemes.
- In HTML email templates, prefer hardcoded base URLs with only path/query params as variables.
- In React, validate `href` props before rendering `<a>` tags.
- Same rule for `window.open(url)`, `location.href = url`, `location.assign` / `replace` and router navigation to URLs that come from the server, a partner or a user: check the scheme first. Route them through one shared helper (`safeOpen`) instead of checking at each call site.
- URLs from profiles, config or a **third-party API response** (SSO links, document links, payment pages) are attacker input. Check the scheme, and the host against an allow-list where the expected hosts are known.
- Server redirects (`?next=`, `?returnUrl=`) accept only relative paths or allow-listed hosts.
- Check the scheme on the server too when the URL is stored (a profile link that must be `https://linkedin.com/...` is validated in the DTO and on every bulk-import path).
- Open external URLs with `window.open(url, "_blank", "noopener,noreferrer")` (and `rel="noopener noreferrer"` on links), so the opened page can't reach back through `window.opener`.

## Correct pattern

```typescript
// GOOD: scheme validation
function isSafeUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith('https://') ||
         trimmed.startsWith('http://') ||
         trimmed.startsWith('/') ||
         trimmed.startsWith('#');
}

// In HTML template
// <a href="https://app.example.com/{{path}}">  (base URL hardcoded)

// GOOD: one helper for window.open
export const safeOpen = (raw: string, allowHosts?: string[]) => {
  let u: URL;
  try { u = new URL(raw, window.location.origin); } catch { return; }
  if (u.protocol !== "https:") return;
  if (allowHosts && !allowHosts.includes(u.hostname)) return;
  window.open(u.href, "_blank", "noopener,noreferrer");
};
```

## Bad pattern

```html
<!-- BAD: full URL from variable -->
<a href="{{redirectUrl}}">Click here</a>

<!-- BAD: no scheme validation -->
<a href="${userProvidedUrl}">Link</a>
```

```typescript
window.open(profile.linkedInUrl);                       // BAD: user-controlled, any scheme
window.open(integrationResponse.redirectUrl, "_blank"); // BAD: third-party value, no noopener
```
