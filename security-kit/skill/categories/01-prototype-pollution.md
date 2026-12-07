# Category 1: Prototype Pollution (`prototype-pollution-loop`)

**Scanner rule ID:** `javascript.lang.security.audit.prototype-pollution.prototype-pollution-loop`
**Severity:** Low

## What the scanner flags

Any `for...in` or `forEach` loop that assigns to an object using a dynamic key from the loop without checking `hasOwnProperty` or filtering out prototype keys.

## Rules

- ALWAYS use `Object.hasOwn(obj, key)` or `obj.hasOwnProperty(key)` before accessing/setting dynamic keys in loops.
- REJECT keys matching `__proto__`, `constructor`, `prototype` when traversing user-influenced data.
- When using `for...in` loops over objects, ALWAYS guard with `hasOwnProperty` check.
- Prefer `Object.keys()` / `Object.entries()` over `for...in` to avoid prototype chain traversal.
- For deep property assignment (nested key paths), validate each segment against dangerous keys.

## Correct pattern

```typescript
// GOOD: guarded loop
for (const key of Object.keys(obj)) {
  if (['__proto__', 'constructor', 'prototype'].includes(key)) continue;
  target[key] = obj[key];
}

// GOOD: nested assignment with guard
function assignNested(obj: Record<string, unknown>, path: string[], value: unknown) {
  const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  let current = obj;
  for (let i = 0; i < path.length - 1; i++) {
    if (DANGEROUS_KEYS.has(path[i])) return;
    if (!Object.hasOwn(current, path[i])) current[path[i]] = {};
    current = current[path[i]] as Record<string, unknown>;
  }
  const lastKey = path[path.length - 1];
  if (!DANGEROUS_KEYS.has(lastKey)) current[lastKey] = value;
}
```

## Bad pattern

```typescript
// BAD: no guard
for (const key in obj) {
  target[key] = obj[key]; // prototype pollution
}

// BAD: forEach without guard
Object.keys(obj).forEach(key => {
  result[key] = obj[key]; // missing hasOwnProperty check
});
```
