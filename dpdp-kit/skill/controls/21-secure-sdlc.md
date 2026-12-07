# Control 21: Secure SDLC (security built into how code is written, reviewed and shipped)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of security safeguards" — general clause; the Rules do not name SDLC practices. Everything below is an engineering interpretation.
**Type:** Process (repo + CI)
**Bindings:** `ciSystem`, `branchProtection`, `prTemplate`, `preCommitHooks`, `securityGate`, `securityRulesSkill`
**Related controls:** 22 SAST, 23 Vulnerability scans, 24 Security UAT, 26 Secrets, 27 Data flow map

## Requirement

What the law asks: reasonable security safeguards, including organisational measures that make them effective (r.6(1)(g)).
What the control means in the app: no change reaches production without (a) a reviewed pull request,
(b) passing automated build, test and security checks, and (c) a recorded privacy/security consideration
for changes that touch personal data. The process is written down and enforced by tooling, not by memory.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Required reviewers — Default: at least 1 approval from someone other than the author; CODEOWNERS for auth, PII, infra paths.
- Blocking vs warning gates — Default: build, unit tests, lint, SAST high/critical and secret scan block merge; medium findings warn.
- Who can bypass a gate and how it is recorded — Default: nobody on the default branch except a named admin, with a PR comment.
- Which CI runs the gates (GitHub Actions, Jenkins, GitLab) — use the existing one; do not add a second CI system.

## Rules

- The default and release branches are protected: no direct pushes, PR + approval required, required status checks. — why: an unprotected branch bypasses every other gate.
- Every PR runs build + tests + lint + SAST (control 22) + dependency scan (control 23) + secret scan (control 26) in CI, not only locally. — why: local hooks are skippable (`--no-verify`).
- Pre-commit hooks are a convenience, never the only gate. Commented-out hooks count as absent.
- The PR template has a "Personal data / security impact" checklist: new PII fields, new third-party recipient, auth changes, logging of PII. — why: feeds controls 19 and 27 when data flows change.
- Changes to auth, session, encryption, PII handling, CI and infra require a CODEOWNERS reviewer.
- CI actions/images are pinned by digest or exact version, never `latest` or a moving tag (security-rules 14). — why: a mutable tag runs whatever the vendor pushes next.
- CI secrets come from the CI secret store, never inline in pipeline files (control 26).
- If the project uses Claude, install the `security-rules` skill (security-kit) so code is written safely in the first place.
- Write the process down: one short `SECURITY.md` / `docs/secure-sdlc.md` stating the gates, owners and exception path.

## Implementation steps

1. Inventory current state: branch protection, CI pipelines per environment, hooks, PR template, CODEOWNERS.
2. Settle the decisions.
3. Add a single `securityGate` CI job/stage reused by every pipeline (or a reusable workflow).
4. Turn on branch protection with the gate as a required check.
5. Add/extend the PR template checklist and CODEOWNERS.
6. Write `docs/secure-sdlc.md`.

## Deliverable

```yaml
# .github/workflows/security-gate.yml (shape; adapt to the project's CI)
on: [pull_request]
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<full-commit-sha>
      - run: <install with lockfile, e.g. pnpm install --frozen-lockfile>
      - run: <lint> && <unit tests>
      - run: <SAST command, fail on high/critical>         # control 22
      - run: <dependency audit, fail on high/critical>     # control 23
      - run: <secret scan, fail on any finding>            # control 26
```

```markdown
<!-- .github/pull_request_template.md excerpt -->
## Personal data / security impact
- [ ] Adds or changes personal-data fields (update data-flow map)
- [ ] Sends personal data to a new third party
- [ ] Touches auth, session, encryption or logging
- [ ] None of the above
```

## Verify

- [ ] A test PR with a failing test / high SAST finding cannot be merged.
- [ ] Direct push to the default branch is rejected.
- [ ] Every environment pipeline (dev, UAT, pre-prod, prod) runs or depends on the gate.
- [ ] No pipeline file contains a literal secret or a `latest` image/action tag.

## Evidence for audit

- Branch protection settings screenshot/export.
- A CI run showing the gate passing, and one showing it blocking.
- `docs/secure-sdlc.md` with owner and date; PR template.
