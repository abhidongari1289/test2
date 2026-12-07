# Category 17: Eval Detected (`eval-detected`)

**Scanner rule ID:** `javascript.browser.security.eval-detected`
**Severity:** Medium

## Rules

- NEVER use `eval()`, `new Function()`, or `setTimeout/setInterval` with string arguments.
- In tests, if `eval` is needed for dynamic assertions, refactor to use direct function calls.

## Config-driven expressions (form rules, templates, show/hide conditions)

Form builders and template engines often store expressions as strings (`"${record.amount > 1000}"`, `showSection: "status === 'OPEN'"`) and run them with `new Function` / `with(context)`. If a record value is spliced into that code text, whoever controls the record runs JavaScript in every viewer's session.

- Evaluate config expressions with a **whitelisted evaluator** (JSON-logic, jexl, expr-eval, or a small parser) that has no access to globals. Never `new Function`, `eval` or `with` on config strings.
- Never splice **data** into **code** text. Values go in as variables to the evaluator, never as part of the expression string.
- Conditions **fail closed**: if a rule can't be parsed or throws, treat it as false (hide the section, keep the field disabled), and log it. Returning `true` on error shows hidden sections when a rule breaks.
- Treat stored form configs as code: only admins can change them, changes are audited, and they're validated on save.
- Labels with `${...}` placeholders need lookup, not evaluation: replace each placeholder with the value at that path, as plain text.
- Removing `eval` / `new Function` lets you drop `unsafe-eval` from the CSP (category 23). Do it in the same change.
- Migrating: list every config that uses expressions, note which reference free-text fields, and test each against the new evaluator before switching.

### Correct pattern

```typescript
import jsonLogic from "json-logic-js";

function evaluateCondition(rule: object, context: Record<string, unknown>): boolean {
  try {
    return jsonLogic.apply(rule, context) === true; // data is a variable, never code
  } catch {
    return false;                                   // fail closed
  }
}

const interpolate = (tpl: string, ctx: Record<string, unknown>) =>
  tpl.replace(/\$\{([\w.]+)\}/g, (_, path) => String(get(ctx, path) ?? "")); // lookup only, no code
```

### Bad pattern

```typescript
const value = new Function("ctx", `with (ctx) { return ${expr}; }`)(context);     // BAD: config string runs as code
const code = template.replace("${name}", record.name);                           // BAD: record value becomes code text
try { return new Function(`return ${rule}`)(); } catch { return true; }          // BAD: fails open
```
