# Category 8: Unsafe Format Strings (`unsafe-formatstring`)

**Scanner rule ID:** `javascript.lang.security.audit.unsafe-formatstring.unsafe-formatstring`
**Severity:** Low

## What the scanner flags

Using template literals with user-controlled variables in logging, error messages, or string construction where format string injection could occur.

## Rules

- In logging statements, pass variables as separate arguments rather than interpolating them into the template string.
- Use `console.log('message: %s', variable)` or structured logging instead of `console.log(\`message: ${variable}\`)`.

## Correct pattern

```typescript
// GOOD: parameterized logging
console.log('Processing user: %s', userId);
logger.info('Request from %s to %s', source, destination);

// GOOD: structured logging
logger.info({ userId, action: 'process' }, 'Processing user request');
```

## Bad pattern

```typescript
// BAD: interpolated logging
console.log(`Processing user: ${userId}`);
logger.info(`Request from ${req.headers.origin} to ${endpoint}`);
```
