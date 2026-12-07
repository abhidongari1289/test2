<!-- security-kit:start — managed by security-kit/install.sh; edit the template, not this block -->
# Security — MANDATORY

- Before writing code that touches auth/session/password, uploads, DTOs, HTML/URLs, regex, file paths, SQL, secrets, TLS, CORS, headers, CI workflows, or dependencies: use the `security-rules` skill and read only the matching category.
- Reuse this project's helpers from `.security-kit/project-bindings.md`; never re-implement a rule.
- A PreToolUse hook checks every Edit/Write/MultiEdit and blocks or warns with the rule id and the one file to read. Edit source files only with Edit/Write/MultiEdit — Bash edits bypass it.

---
<!-- security-kit:end -->
