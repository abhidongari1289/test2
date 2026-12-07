# Category 13: Insecure Document Method (`insecure-document-method`)

**Scanner rule ID:** `javascript.browser.security.insecure-document-method.insecure-document-method`
**Severity:** Low

## Rules

- Avoid `document.write()` — use DOM manipulation APIs instead.
- For font loading, use CSS `@font-face` or the Font Loading API instead of `document.write()`.
- Never build HTML by interpolating values into a string for `document.write`, `innerHTML` (category 5) or a new window or iframe (`win.document.write(`<img src="${url}">`)`): an `about:blank` window is same-origin, so injected markup runs with your app's access. Create the element and set `.src`, or open the URL directly after checking its scheme (category 3).
- Validate stored image / logo URLs on the server when they are saved (scheme `https:`, expected host or storage key), so a crafted value never reaches the page.

## Correct pattern

```typescript
const win = window.open("", "_blank");
const img = win!.document.createElement("img");
img.src = previewUrl;                  // property, not HTML
win!.document.body.appendChild(img);
```

## Bad pattern

```typescript
win.document.write(`<img src="${previewUrl}" />`); // BAD: a quote in the value adds an event handler
```
