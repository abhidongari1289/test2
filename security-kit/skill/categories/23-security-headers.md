# Category 23: Security Headers Have One Owner (CWE-1021, CWE-693)

**Binding:** `headersSource`

## Rules

- Every HTML response sets `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security`, and a `Content-Security-Policy`.
- Headers are set in exactly one place — the project's `headersSource` (CDN edge function, reverse proxy, or `helmet`). Change them there, not per page.
- Roll out CSP as `Report-Only` first, then enforce. Do not add inline `<script>` blocks, inline event handlers, or new third-party origins without updating the policy.
- Never design features that require the app to be framed by another origin.
- The CSP must not need `unsafe-eval`. If it does, something runs strings as code (category 17); fix that instead of allowing it.
