# Category 6: Path Traversal (`path-join-resolve-traversal`)

**Scanner rule ID:** `javascript.lang.security.audit.path-traversal.path-join-resolve-traversal`
**Severity:** Medium

## What the scanner flags

Using `path.join()` or `path.resolve()` with variables that could contain `../` sequences, enabling directory traversal attacks.

## Rules

- ALWAYS validate the resolved path stays within the intended base directory.
- Reject input containing `..` or absolute paths when relative paths are expected.
- Use a dedicated path validation utility.

## Correct pattern

```typescript
// GOOD: validate resolved path
import * as path from 'path';

function safePath(baseDir: string, userInput: string): string {
  const resolved = path.resolve(baseDir, userInput);
  const normalizedBase = path.resolve(baseDir) + path.sep;
  if (!resolved.startsWith(normalizedBase) && resolved !== path.resolve(baseDir)) {
    throw new Error('Path traversal attempt blocked');
  }
  return resolved;
}
```

## Bad pattern

```typescript
// BAD: unvalidated path construction
const filePath = path.join(uploadDir, req.params.filename);
const content = fs.readFileSync(filePath);

// BAD: user controls part of the path
const templatePath = path.resolve(templatesDir, userSelectedTemplate);
```
