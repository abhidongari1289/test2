# Category 4: XSS — Variable in `<script>` Tag (`unknown-value-with-script-tag`, `var-in-script-tag`)

**Scanner rule IDs:**

- `javascript.lang.security.audit.unknown-value-with-script-tag.unknown-value-with-script-tag`
- `generic.html-templates.security.var-in-script-tag.var-in-script-tag`
**Severity:** Low-Medium

## What the scanner flags

Dynamic variables embedded inside `<script>` tags in HTML templates or server-rendered responses.

## Rules

- NEVER inject server-side variables into inline `<script>` blocks.
- Use `data-*` attributes on HTML elements and read them from JS, or use JSON serialization with proper escaping.
- For server-rendered redirects, use `<meta http-equiv="refresh">` instead of `<script>window.location</script>`.
- Escape values for both HTML attribute context AND JavaScript string context separately.

## Correct pattern

```typescript
// GOOD: meta refresh instead of script-based redirect
const safeUrl = redirectUrl.replace(/[^a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=%]/g, '');
res.send(`<meta http-equiv="refresh" content="0;url=${safeUrl}">`);

// GOOD: data attribute approach
res.send(`<div data-config="${escapeHtml(JSON.stringify(config))}"></div>
<script>const config = JSON.parse(document.querySelector('[data-config]').dataset.config);</script>`);
```

## Bad pattern

```html
<!-- BAD: variable directly in script -->
<script>window.location.href = '{{redirectUrl}}';</script>

<!-- BAD: template variable in script block -->
<script>var data = ${JSON.stringify(serverData)};</script>
```
