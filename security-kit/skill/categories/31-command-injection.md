# Category 31: OS Command Injection (`detect-child-process`)

**Scanner rule ID:** `javascript.lang.security.detect-child-process.detect-child-process`
**Severity:** High

## What the scanner flags

Calling `child_process.exec` / `execSync` (or `spawn` with `shell: true`) with a command string built from variables. The string goes through `/bin/sh`, so `$()`, backticks, `;`, `|` and `&&` in any part of it run as shell commands.

## Rules

- NEVER build a shell command string from variables. Use `execFile` / `spawn` with an **argument array** and no shell (`execFile("7z", ["a", out, "-p" + pw, ...files])`).
- Escaping by hand (replacing `"`, wrapping in quotes) is not enough: `$()` and backticks still run inside double quotes. Don't write your own shell escaping.
- File names users upload (`originalname`) are attacker-controlled. Never use them as a path or argument. Store and archive files under **server-generated names** and keep the original name only as metadata.
- Values built from user fields (passwords made from a name or date of birth, labels) are input too. Pass them as separate arguments, never inside a string.
- Prefer a library over a CLI when one exists (an archive or PDF library instead of shelling out).
- Put `--` before positional arguments when the tool supports it, so a value starting with `-` can't become an option.
- If a shared helper already runs the tool safely, reuse it instead of a new `exec` call.

## Correct pattern

```typescript
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);

const entries = files.map((f, i) => path.join(workDir, `doc-${i}${safeExt(f.mimetype)}`)); // server names
await run("7z", ["a", "-tzip", `-p${password}`, "--", archivePath, ...entries]);              // no shell
```

## Bad pattern

```typescript
exec(`7z a "${archive}" -p"${password}" ${files.map((f) => `"${f.originalname}"`).join(" ")}`);
// BAD: "x$(curl a.tld|sh).pdf" as an uploaded file name runs on the server
execSync("convert " + req.body.input + " out.png"); // BAD: shell string from the request
```
