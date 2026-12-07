# Category 12: Incomplete Sanitization (`incomplete-sanitization`)

**Scanner rule ID:** `javascript.lang.security.audit.incomplete-sanitization.incomplete-sanitization`
**Severity:** Low

## Rules

- When sanitizing strings, use `replaceAll()` instead of `replace()` (which only replaces the first occurrence).
- Or use regex with the global flag: `.replace(/pattern/g, replacement)`.
- For HTML sanitization, use DOMPurify rather than manual string replacement.
