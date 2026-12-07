# Category 5: `dangerouslySetInnerHTML` (`react-dangerouslysetinnerhtml`)

**Scanner rule ID:** `typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml`
**Severity:** Medium

## What the scanner flags

Any usage of `dangerouslySetInnerHTML` in React components.

## Rules

- AVOID `dangerouslySetInnerHTML` entirely when possible.
- If absolutely required (rich text rendering, template preview), ALWAYS sanitize with DOMPurify first.
- Create a dedicated sanitized renderer component rather than inline `dangerouslySetInnerHTML`.
- For Handlebars/template preview, sanitize the compiled output before rendering.

## Correct pattern

```tsx
// GOOD: sanitized wrapper component
import DOMPurify from 'dompurify';

function SafeHtmlRenderer({ html }: { html: string }) {
  const sanitized = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
  return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
}
```

## Bad pattern

```tsx
// BAD: unsanitized HTML
<div dangerouslySetInnerHTML={{ __html: userContent }} />

// BAD: even server content should be sanitized
<div dangerouslySetInnerHTML={{ __html: apiResponse.htmlContent }} />
```
