# Control 10: SQL Injection and XSS Protection (keep user data from being read as instructions)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-100, R-101, R-103, R-104. Re-check them against the official text before sign-off. The breach-notification rule is not cited because it has not been opened (R-105, TO VERIFY).
**Type:** Feature
**Bindings:** `dataAccessLayer`, `identifierMap`, `inputValidator`, `htmlSanitizer`, `outputEncoder`, `urlGuard`, `securityHeaders`, `errorHandler`, `eventLogger`, `dbAccountConfig` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, NN Access control and roles, NN Audit logging and retention, NN File upload handling, NN Secure configuration and dependency upkeep (numbers to be assigned by the kit)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect and investigate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not mention SQL injection or cross-site scripting. This control is one technical safeguard that supports the duty, and the mapping to Rule 6(1) clauses is an interpretation (see D9).

What the control means in the app: Data typed by a user, read from a file, or received from another system is only ever treated as data. It never becomes part of a database command, a page's script, or a template. Names of columns and sort fields come from fixed choices the application controls. Rich text is cleaned by a maintained library before it is shown. Errors show nothing about the database. An auditor can see the rules enforced in code, the headers delivered, the rejected attempts logged, and test results.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 16).

- **D1 Column, table and sort names from a request** (R-36, R-38, R-41). Options: a fixed list per endpoint / any real column of the entity (a metadata check) / a metadata check minus a list of sensitive columns. Default if the team has no preference: a fixed list per endpoint, because OWASP names it the primary defence and a metadata check lets callers search and sort on every column. Also decide how the rule applies to raw-fragment features of the data access library (the OWASP sheet does not name them; applying the rule is an inference).
- **D2 Where to sanitise rich text** (R-02, R-09, R-52, R-64). Options: at output only / on save only / both. Default if the team has no preference: at output always, plus on save when the content leaves the app (emails, exports), because output is the last step before the browser and a save-time pass covers a render site someone forgets.
- **D3 CSP rollout** (R-24, R-84). Options: enforce a full policy now / enforce the safe subset (`object-src`, `base-uri`, `frame-ancestors`) now and run the script policy in report-only mode first / report-only only. Default if the team has no preference: enforce the safe subset now and run the script policy report-only with reporting switched on, then enforce, because OWASP calls report-only a precursor and a full policy can break pages that nobody has audited.
- **D4 Target ASVS level** (R-24, R-27). Options: L1 / L2 / L3. Default if the team has no preference: L2, because the data is sensitive personal data. Several header rules differ by level (CSP is L2, CSP reporting is L3).
- **D5 Log retention and scope** (R-103, R-107). Options: keep security and rejected-input events 365 days / 180 days / follow written legal advice. Default if the team has no preference: 365 days, because it satisfies the longest of the three sources. Confirm whether rejected-input events count as "logs of processing" under Rule 8(3).
- **D6 Status of cheat-sheet rules** (research notes, section 16 item 6). Options: every MUST in this card is binding / only ASVS-backed rules are binding and the rest are advice. Default if the team has no preference: every MUST is binding, because the card is the team's own standard and mixed levels are hard to audit.
- **D7 Editions to cite.** Options: WSTG v4.2 / WSTG Latest (dev) / wait for v5.0. For CSP: cite OWASP and ASVS for requirements and CSP3 only for directive meaning. Default if the team has no preference: WSTG v4.2 and OWASP/ASVS, because v4.2 is the canonical edition and CSP3 is a Working Draft (R-93, R-99).
- **D8 Target ASVS version.** Options: v5.0.0 / a later tag. Default if the team has no preference: v5.0.0, because it is the version the research used.
- **D9 DPDP clause mapping** (R-101, R-102). Options: map to Rule 6(1)(b) access control and 6(1)(c) logging only / also claim 6(1)(a) data security measures. Default if the team has no preference: map to (b) and (c) and mention (a) as an interpretation, because the text does not name injection controls. Confirm with legal advice.
- **D10 Trusted Types** (R-70). Options: required / recommended later / out of scope. Default if the team has no preference: recommended later, because OWASP says "where supported" and it needs refactoring of every script that writes HTML.
- **D11 Scope of "injection"** (research notes, section 16 item 11). Options: SQL and XSS only / SQL, XSS, template and spreadsheet-export injection / every injection class in ASVS V1. Default if the team has no preference: SQL, XSS, template and spreadsheet-export injection, because those are the ones that appear in this kind of app. The template-injection and spreadsheet-export rules apply only if this default or wider is chosen.
- **D12 Exceptions** (research notes, section 16 item 12). Options: no exceptions / written exception approved by the security owner, time-limited and logged / team lead approval. Default if the team has no preference: a written, time-limited exception approved by the security owner and kept in a register, because no source covers this and an auditor will ask.
- **D13 Depth of injection testing** (R-89). Options: harmless probes only / harmless probes plus an automated scanner in a test environment / the full WSTG technique list (UNION, time delay, out-of-band) in a test environment. Default if the team has no preference: harmless probes plus an automated scanner, in non-production only, because the aggressive techniques risk damaging data.
- **D14 Validation approach** (R-16, R-48, R-49). Options: a schema or type check on every input / a schema check plus an explicit allow list for names and fixed-choice fields. Default if the team has no preference: both, because a type check proves "a string", not "one of the allowed values".
- **D15 Routes that bypass the shared validation layer.** Options: bring them under the shared layer / validate each by hand and record it. Default if the team has no preference: bring them under the shared layer, because hand validation drifts.

## Rules

**Database access**
- Every database query MUST send user-influenced values to the database as bound parameters and NEVER inside the query text. (R-06, R-35, R-46)
- Query text MUST NEVER be built by joining untrusted text, including in search, reports, exports, imports and batch jobs. (R-06, R-35, R-44)
- A table, column or sort name that comes from a request MUST be replaced with a value from a fixed set the application controls, and the request text MUST NEVER be placed in the query. (R-07, R-36, R-38; see D1)
- Sort direction MUST be mapped to the literal `ASC` or `DESC`, and the request text MUST NEVER be appended. (R-36)
- Manual escaping MUST NEVER be the only defence for a value or a name. (R-07, R-37)
- Raw-query and raw-fragment features of any data access library MUST follow the same rules as hand-written queries. (R-06, R-41; see D1)
- Dynamic query text built inside a stored procedure MUST bind its values and take names from fixed mappings. (R-40, R-47)
- Parameter binding MUST be done by the database driver on the server and NEVER by joining text in a client library. (R-46)
- Values read from stored data, other services or files MUST receive the same query handling as request values. (R-44)
- The application's database account MUST NEVER have administrator rights, and each application MUST use its own account with only the rights it needs. (R-42)

**Validation**
- Every input that affects a business or security decision MUST be validated on the server against an allow list of values, patterns or ranges. (R-16, R-17, R-48; see D14)
- Client-side validation MUST NEVER be the only validation. (R-17, R-50)
- A request that fails validation MUST be rejected with a client error, and the system MUST NEVER continue with partly validated data. (R-51, R-34)
- Query-string, path and header inputs MUST pass through the same validation mechanism as body fields. (R-16, R-17; see D15)
- Request size and parser limits MUST be set before the body is parsed. (R-53)
- Every input entry point MUST be listed in an inventory with its validation rule and owner. (R-15, R-89)

**Output and the browser**
- Untrusted data MUST be encoded for the context where it is written: HTML body, attribute, JavaScript, URL or CSS. (R-03, R-05, R-62)
- Output encoding MUST be the last step before the data reaches the interpreter. (R-02)
- Untrusted data MUST be decoded only once. (R-01)
- Text MUST be written to a page with functions that treat it as text. (R-20, R-65, R-73)
- Untrusted data MUST NEVER be written to an HTML-writing sink unless it was sanitised first. (R-65, R-75)
- Untrusted data MUST NEVER be passed to dynamic code evaluation. (R-10, R-76)
- Untrusted URLs MUST be limited to safe protocols and MUST NEVER allow `javascript:` or `data:`. (R-04, R-62, R-66)
- User-supplied HTML MUST be sanitised with a maintained sanitiser library before it is put into a page. (R-09, R-52, R-64; see D2)
- Sanitised HTML MUST NEVER be changed after sanitising. (R-64)
- The sanitiser library MUST be kept up to date on a defined schedule. (R-64)
- Raw HTML inside markdown or other scriptable content MUST be sanitised or disabled. (R-12)
- Templates MUST NEVER be built from untrusted input, and values inserted into templates MUST be escaped by the template engine. (R-13)
- Event handlers MUST NEVER be built from strings. They MUST be attached with functions. (R-67, R-77)
- Previews of untrusted HTML MUST run in a frame with every sandbox restriction on. (R-19)
- Spreadsheet exports MUST escape field values that start with `=`, `+`, `-`, `@`, a tab or a null. (R-08; applies if D11 includes it)

**Headers**
- A `Content-Security-Policy` header MUST be present on every response and MUST include `object-src 'none'` and `base-uri 'none'`. (R-24, R-83; see D3)
- Every response MUST carry the CSP `frame-ancestors` directive. (R-26)
- Every response MUST carry `X-Content-Type-Options: nosniff`. (R-25)
- Every response MUST carry `Strict-Transport-Security` with a `max-age` of at least one year. (R-23)
- The CSP header MUST specify a reporting location that someone monitors. (R-27, R-85; L3, see D4)
- Cookies not meant for scripts MUST be marked HttpOnly. (R-22)
- CSP MUST NEVER be the only defence against XSS. (R-68, R-80, R-95)

**Errors and logging**
- Error responses MUST NEVER contain stack traces, query text, secrets or tokens, and MUST be a generic message. (R-33, R-57)
- A failure inside validation or query building MUST deny the request and MUST NEVER let it proceed. (R-34)
- Rejected input and attempts to bypass validation MUST be logged with event type, time and request identifier. (R-31)
- Logs MUST NEVER contain full rejected input bodies, secrets or unmasked personal data. (R-30, R-55)
- Untrusted values written to logs MUST be encoded to prevent log injection. (R-32)
- Security event logs MUST be kept for at least one year, and at least 180 days within India. (R-101, R-103, R-107; see D5)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend framework, backend framework, data access library, database, template engine, HTML sanitiser, markdown and rich-text libraries, where security headers are set (application, gateway or CDN), and how errors are returned. Resolve each binding in `.dpdp-kit/project-bindings.md`. List every input entry point (forms, query strings, headers, uploads, imports, integrations, batch jobs) into the inventory. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build `inputValidator` as a single shared layer that runs on every input location (body, query, path, header). Reject on failure with a client error. Set size and parser limits before parsing.
3. Route all database access through `dataAccessLayer` so every value is bound. Search the code for queries built from text and replace each one.
4. Build `identifierMap` per endpoint, following D1, for every request-supplied table, column and sort name, and map sort direction to the literals `ASC` and `DESC`.
5. Search every raw-query and raw-fragment use and make it follow steps 3 and 4. Add a static analysis rule that flags string-built queries, so new ones fail the build.
6. Create one `htmlSanitizer` wrapper around the chosen maintained library and make every place that inserts HTML use it. Add a static analysis rule that flags direct HTML-writing sinks, dynamic code evaluation and string-built event handlers.
7. Create `urlGuard` that allows only the safe protocols and use it wherever a URL is written to a page, a link or a navigation.
8. Set the headers in `securityHeaders` at the delivery point found in step 1, following D3 and D4. Check with a request that every response (pages, API, errors, redirects) carries them.
9. Set `errorHandler` globally to return a generic message and send detail to the log only. Make validation and query failures deny the request.
10. Add logging through `eventLogger` for rejected input and bypass attempts, with no full bodies or personal data, with encoding for untrusted values, and with retention set from D5.
11. Set `dbAccountConfig` so each application has its own account with only the rights it needs and no administrator rights.
12. Put the sanitiser and data access libraries on an update schedule with automated alerts.
13. Turn each line under "Verify" into an automated or manual test.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D15 and a list of rules marked "pending decision". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// Values are bound. Names come from a fixed map. Direction is a literal.
const SORTABLE = { name: "customer_name", created: "created_at" } as const;

async function listCustomers(db: Db, q: { sortBy?: string; dir?: string; term?: string }) {
  const column = SORTABLE[q.sortBy as keyof typeof SORTABLE] ?? SORTABLE.created; // fixed set
  const direction = q.dir === "desc" ? "DESC" : "ASC";                           // literal
  const sql = `SELECT id, customer_name FROM customers
               WHERE customer_name ILIKE $1 ORDER BY ${column} ${direction}`;    // only fixed text
  return db.query(sql, [`%${q.term ?? ""}%`]);                                   // value bound
}

// Text is written as text. HTML is sanitised once, then left alone.
element.textContent = untrustedName;
element.innerHTML = htmlSanitizer.clean(untrustedRichText);

// URLs: safe protocols only.
const href = urlGuard.allow(untrustedUrl, ["https:", "http:", "mailto:"]) ?? "#";

// Errors: generic to the caller, detail to the log.
function onError(err: Error, req: Req, res: Res) {
  eventLogger.error({ requestId: req.id, kind: err.name });   // no query text, no body
  res.status(err instanceof ValidationError ? 400 : 500).json({ message: "Request could not be processed." });
}
```

## Bad pattern

```typescript
// BAD: the sort name and the value are joined into the query text.
const sql = "SELECT * FROM customers WHERE customer_name LIKE '%" + term + "%' ORDER BY " + req.query.sortBy;

// BAD: "cleaning" by removing bad words. A deny list is easy to get around.
const cleaned = comment.replace(/<script>/gi, "");
element.innerHTML = cleaned;

// BAD: trusting that input is safe because the form checked it in the browser.
if (clientSideCheckPassed) { saveWithoutServerValidation(body); }

// BAD: the error response shows the database message.
res.status(500).json({ error: err.message, query: failedSql });
```

## Verify

Run only in a test environment you own or have written permission to test (D13).

- [ ] A search term containing a single quote returns a normal result or an empty list, never a database error. (positive)
- [ ] A sort field that is not in the fixed set falls back to the default order or is rejected, with no database error. (negative)
- [ ] A sort field with a space or punctuation after a valid name is rejected or falls back. (negative)
- [ ] A sort direction other than `ASC` or `DESC`, an empty one and a lowercase one are rejected or normalised. (negative and edge)
- [ ] A filter key with a dotted unknown alias is rejected or ignored with no database error. (negative)
- [ ] The same inputs give the same safe result through the gateway and directly to the service. (edge)
- [ ] An unknown field and an over-long value in a request body are rejected with a client error. (negative)
- [ ] A route that takes only query or path parameters rejects an invalid value the same way as a body field. (negative)
- [ ] An oversized request body is refused before parsing. (edge)
- [ ] A rich text field keeps bold text and removes an image error handler, a script tag and an iframe. (positive and negative)
- [ ] Every other rich text field and preview in the app gives the same result. (edge)
- [ ] A `javascript:` link in a field is removed or made inert. (negative)
- [ ] A variable containing angle brackets shows as text in an email or template output. (positive)
- [ ] A preview of HTML containing a script does not run it. (negative)
- [ ] A URL returned by another service that is not `https` is not opened or written into a page. (negative)
- [ ] Markdown containing raw HTML shows as text or is cleaned. (negative)
- [ ] The main page and an API response both carry the CSP, `nosniff`, `frame-ancestors` and HSTS headers. (positive)
- [ ] An error page and a redirect response carry the same headers. (edge)
- [ ] A deliberate inline script in a test build is reported in the browser console or the report endpoint. (positive)
- [ ] The CSP report location receives a report during the test and someone is assigned to read it. (positive)
- [ ] An error caused by bad input shows a generic message, with no query text or stack trace. (negative)
- [ ] A forced failure in validation denies the request. (negative)
- [ ] A rejected request appears in the log with type, time and request identifier. (positive)
- [ ] The log line for a rejected request does not contain the body, secrets or personal data. (negative)
- [ ] A rejected value containing a line break does not create a fake log entry. (edge)
- [ ] The log retention setting is at least 365 days and at least 180 days in India. (positive)
- [ ] The application's database account cannot create or drop tables or read system tables. (negative)
- [ ] A static analysis run fails on a query built from text and on a direct HTML-writing sink added in a test commit. (negative, steps 5, 6)
- [ ] The sanitiser library version is current according to the update schedule. (positive)
- [ ] The input inventory lists every entry point found by searching the code. (edge)

## Evidence for audit

- The input entry-point inventory, with validation rule and owner for each entry.
- The recorded answers to D1 to D15 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with request and response captures (secrets removed) for the injection and XSS tests.
- A header capture from the main page, an API response, an error response and a redirect.
- A sample of rejected-input log lines (no bodies, no personal data), and the retention setting.
- Static analysis configuration and a failing run showing it catches string-built queries and unsafe HTML sinks.
- The sanitiser and data access library versions with the update schedule.
- The database account list showing each application's own account and rights.
- The exceptions register, if any exceptions were approved (D12).
- A screenshot or capture of the CSP report receiving a test report.