# security-kit

Secure-coding rules plus a Claude Code hook that applies them **while code is being written**, not after a scan.
It targets TypeScript/Node (NestJS), React, and Python repos.

- **Part 1 — SAST:** patterns Semgrep-based scanners flag (e.g. Flying Duck): eval, TLS bypass, SQL strings and query-builder identifiers, XSS sinks, path traversal, OS command injection, and more.
- **Part 2 — VAPT:** logic flaws pentesters exploit and scanners miss: client-only logout, password changes that keep old sessions alive, unvalidated uploads, unbounded DTOs, user enumeration, missing headers, autocomplete, gateway path/ACL bypasses, open admin routes, cross-portal tokens, interchangeable access/refresh tokens, identity taken from the request, what frontend bundles expose (categories 25–30), records fetched by id without an ownership check, secrets and DB errors in responses, outbound calls to user-set URLs (categories 32–34), notification endpoints used as a mailer, business rules enforced only in the UI, weak or logged OTPs, OAuth/SSO flows without bound state (categories 35–38), permission checks done only in the browser (category 39), predictable or hardcoded fallback credentials, config that silently falls back instead of failing closed, secrets and PII in logs, sensitive data left in client storage (categories 40–43), WebSocket channels without per-destination checks, pending or deactivated accounts with full access and tenant joins by email domain, missing security audit trails and denial logs, HTML injection into server-side PDF rendering, formula injection in CSV/Excel exports, and security fixes without regression tests or data clean-up (categories 44–49).

## How it works

1. `CLAUDE.md` gets a short managed block (about 150 tokens) that points Claude at the `security-rules` skill.
2. The skill loads on demand. Only its one-line description is always in context; its index (`SKILL.md`) loads when the task matches, and Claude then reads only the matching `categories/NN-*.md` file (about 300–600 tokens each).
3. Before every Edit/Write/MultiEdit, `hooks/security-check.sh` scans the new code. It runs outside the model and costs no tokens unless it reports something:
   - **block** (exit 2) — the edit is rejected and Claude sees why, so it rewrites the code.
   - **warn** — the edit goes through and the warning is fed back to Claude as context.
   Every message names the rule id and the single category file to read.
4. `.security-kit/` in the host repo maps each generic rule to that repo's own helpers, so Claude reuses them instead of reinventing them.

## Layout

```
security-kit/
  skill/SKILL.md               skill index: category -> file -> hook rule ids
  skill/categories/            one file per rule category (49 + SCA) — same in every repo
  hooks/security-check.sh      the hook — same in every repo
  templates/                   blank project files + the CLAUDE.md block
  tests/selftest.sh            verifies the hook (uses the blank template config)
  install.sh                   wires the kit into a host repo

<host-repo>/                   PER REPO — never touched by kit updates
  .security-kit/
    project-bindings.md        rule -> this repo's helper (read by Claude)
    security.config.json       bindings regexes, skip paths, severity overrides (read by the hook)
  .claude/settings.json        hook registration (written by install.sh)
  .claude/skills/security-rules  symlink -> ../../security-kit/skill
```

## Add to a repo (git submodule)

```bash
git submodule add <kit-repo-url> security-kit
bash security-kit/install.sh .
```

Then:

1. Fill in `.security-kit/project-bindings.md`. Write "none — build it" for any helper that doesn't exist yet.
2. Fill in `bindings` in `.security-kit/security.config.json` with regexes for the same helpers. Empty values fall back to generic defaults, so the hook works before you fill it in; you just get generic hints.
3. Run `bash security-kit/tests/selftest.sh`.
4. If the installer warned that something is gitignored, add the un-ignore patterns it prints to `.gitignore`.
5. Commit `.gitmodules`, `security-kit`, `.security-kit/`, `.claude/settings.json`, the `.claude/skills/security-rules` symlink, and `CLAUDE.md`.
6. Restart Claude Code and check `/hooks` and `/skills`.

Teammates clone with `git clone --recurse-submodules`, or run `git submodule update --init` in an existing clone. Running `git config submodule.recurse true` once makes `pull` and `checkout` update the kit automatically. If the kit is missing, the hook prints a reminder and does not block.

## Change a rule and push it back

```bash
cd security-kit
git switch main                 # a submodule starts on a detached HEAD; commits there belong to no branch
# edit skill/categories/*.md or hooks/security-check.sh, add a case to tests/selftest.sh
bash tests/selftest.sh
git commit -am "rules: <what changed>" && git push
cd ..
git add security-kit && git commit -m "chore: bump security-kit"    # pins the host repo to the new version
```

Other repos pick it up with `git submodule update --remote security-kit`, then re-run `bash security-kit/install.sh .` (which refreshes the CLAUDE.md block and hook command) and commit the bump.

## Without git submodules

`bash security-kit/install.sh /path/to/other-repo` copies the kit instead. Copies drift, so use this only for one-off trials.

## Configuration (`.security-kit/security.config.json`)

| Key | Purpose |
|---|---|
| `fileExtensions` | File types the hook scans |
| `skipPaths` | Globs to ignore (tests, build output) |
| `dtoFileGlob` | Files where email fields must have `@IsEmail` |
| `severity` | Per-rule override: `{ "cors-wildcard": "block", "sql-template-literal": "off" }`. Rule ids are listed in `skill/SKILL.md` |
| `bindings.<name>.pattern` | Regex (grep -E) that means "the project's helper is used". It suppresses the matching warning |
| `bindings.<name>.hint` | Text appended to the warning, telling Claude exactly what to call |

## Requirements and limits

- Requires `bash` and `jq`. If `jq` is missing, the hook shows an error but does not block.
- The hook sees one edit, not the whole file. DTO checks add about 8 lines of surrounding file context and check each property separately; other rules see only the edit. That's why logic rules warn instead of block.
- Edits made through Bash (`sed`, heredocs) bypass the hook. The CLAUDE.md block tells Claude not to do that.
- This is a guardrail for AI-written code, not a scanner replacement. Keep the SAST/SCA scan and VAPT in CI and release.
