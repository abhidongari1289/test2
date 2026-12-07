# Category 47: Server-Side HTML-to-PDF and Image Rendering Escapes Input and Has No Network (CWE-79, CWE-918, CWE-116)

**Bindings:** `documentRenderer`, `templateEscaper`

A server that renders HTML into a PDF or image (Puppeteer, Playwright, wkhtmltopdf, WeasyPrint, headless Chrome, a "generate certificate / contract / report" feature) is a browser running inside your network. A company name like `<img src="http://169.254.169.254/...">` or `<iframe src="file:///etc/passwd">` makes it fetch internal URLs or local files and print the result into the document.

## Rules

- Escape **every** user-supplied value inserted into a render template: names, addresses, notes, file names, values from imports. Use a template engine with auto-escaping on (Handlebars `{{ }}`, EJS `<%= %>`, Jinja2 autoescape) and never the raw form (`{{{ }}}`, `<%- %>`, `| safe`) for user data. Never build the HTML with string concatenation or template literals.
- Rich text that must keep formatting goes through an allow-list sanitiser (DOMPurify / bleach) that drops `script`, `iframe`, `object`, `embed`, `link`, `meta`, `style` with `url()`, event handlers and non-http(s) URLs.
- Run the renderer with **no network access**, or block every request except your own static assets: request interception that aborts anything not on an allow-list, and always aborts `file:`, private IP ranges and cloud metadata addresses (category 34).
- Disable JavaScript in the renderer unless the template needs it. wkhtmltopdf: `--disable-local-file-access`, `--disable-javascript`. Puppeteer / Playwright: `setJavaScriptEnabled(false)`, request interception on.
- Load images, fonts and CSS from local files or embedded `data:` URIs you control, not from URLs in user data. A user-supplied logo is uploaded, validated (category 20) and embedded, not fetched by URL at render time.
- Run the renderer as a low-privilege process or in a separate container with no credentials, no cloud role and a timeout. Kill it after each job.
- Keep the renderer and its browser binary patched (category SCA). Old headless Chrome builds have known sandbox escapes.
- The same rules apply to email HTML built on the server and to SVG or Office files converted to PDF.
- Test: set a profile field to `<img src="http://127.0.0.1:1/x">`, `<iframe src="file:///etc/passwd">` and `<script>document.write(1)</script>`, generate the document, and check that the markup prints as text and that no outbound request was made.

## Correct pattern

```typescript
const html = Handlebars.compile(templateSource)({ companyName: company.name, items }); // {{ }} escapes

const page = await browser.newPage();
await page.setJavaScriptEnabled(false);
await page.setRequestInterception(true);
page.on("request", (r) => (r.url().startsWith("data:") ? r.continue() : r.abort())); // no network
await page.setContent(html, { waitUntil: "load", timeout: 15_000 });
const pdf = await page.pdf({ format: "A4" });
```

## Bad pattern

```typescript
const html = `<h1>${company.name}</h1><img src="${company.logoUrl}">`; // BAD: unescaped, fetches any URL
await page.goto(`data:text/html,${html}`);                           // BAD: JS on, network open
execFile("wkhtmltopdf", [inputHtml, out]);                            // BAD: local file access and JS left on
```
