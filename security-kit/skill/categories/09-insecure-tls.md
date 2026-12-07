# Category 9: Insecure TLS (`bypass-tls-verification`)

**Scanner rule ID:** `problem-based-packs.insecure-transport.js-node.bypass-tls-verification`
**Severity:** Medium

## What the scanner flags

Setting `rejectUnauthorized: false` in TLS/SSL options or setting `NODE_TLS_REJECT_UNAUTHORIZED=0`.

## Rules

- ALWAYS set `rejectUnauthorized: true` in production TLS configurations.
- NEVER set `NODE_TLS_REJECT_UNAUTHORIZED=0` in environment configs.
- If TLS bypass is needed for local dev only, gate it behind an explicit, default-off flag with a comment (see the next rule).
- Don't make TLS verification depend on `NODE_ENV` alone: images built or started with `NODE_ENV=dev` (a common Dockerfile default) then ship with verification off. Use an explicit opt-in flag that defaults to verifying (e.g. `ALLOW_INSECURE_TLS=true` for local only), and build production images with `NODE_ENV=production`.
