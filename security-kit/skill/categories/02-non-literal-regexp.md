# Category 2: Non-Literal RegExp (`detect-non-literal-regexp`)

**Scanner rule ID:** `javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp`
**Severity:** Medium

## What the scanner flags

Using `new RegExp(variable)` where the variable could contain user input, enabling ReDoS attacks or regex injection.

## Rules

- NEVER pass user-controlled strings directly to `new RegExp()`.
- Always escape user input before constructing RegExp: use a `safeRegex()` helper.
- Prefer literal regex (`/pattern/`) when the pattern is known at compile time.
- For password validation and similar, use pre-compiled literal regex patterns, not dynamic ones.

## Correct pattern

```typescript
// GOOD: use a safe regex helper
function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const safePattern = new RegExp(escapeRegExp(userInput), 'i');

// GOOD: pre-compiled literal regex for password validation
const PASSWORD_RULES = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  digit: /\d/,
  special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
};
```

## Bad pattern

```typescript
// BAD: user input directly in RegExp
const regex = new RegExp(userInput);
const filtered = items.filter(item => regex.test(item.name));

// BAD: dynamic password rules from config
const rule = new RegExp(config.pattern); // if config is external
```
