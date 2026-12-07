# Category 11: Insecure Object.assign (`insecure-object-assign`)

**Scanner rule ID:** `javascript.lang.security.insecure-object-assign.insecure-object-assign`
**Severity:** Medium

## Rules

- Do not use `Object.assign(target, untrustedSource)` without filtering keys.
- Prefer destructuring with explicit known keys: `const { a, b } = source;`
- If dynamic merge is needed, filter keys through an allowlist first.
