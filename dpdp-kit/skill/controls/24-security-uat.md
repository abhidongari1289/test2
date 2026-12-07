# Control 24: Perform Security UAT (security testing before release)

**DPDP:** DPDP Rules 2025 r.6(1)(g) — general clause; pre-release security testing is an engineering interpretation, not named in the Rules.
**Type:** Process (QA + security)
**Bindings:** `testEnvironment`, `testAccounts`, `securityTestPlan`, `pentestReports`, `findingTracker`, `releaseChecklist`
**Related controls:** 21 Secure SDLC, 22 SAST, 23 Vulnerability scans, 28 No prod data in UAT

## Requirement

What the law asks: organisational and technical measures that make security safeguards effective (r.6(1)(g)).
What the control means in the app: before a release (and at least yearly for the whole app), the running
application is tested for security in a production-like environment, by people following a written test
plan; release is blocked until critical/high findings are fixed or formally accepted.

Two levels:
- Per-release security test cases run by QA (authorisation, session, input, uploads, headers).
- Periodic independent VAPT / penetration test by a third party or a separate internal team.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Who runs per-release tests (QA, security team) and who signs off — Default: QA runs, tech lead signs off.
- Independent VAPT frequency — Default: yearly and after major architecture changes.
- Release blocking rule — Default: no open critical/high from this cycle; medium needs a dated plan.
- Roles to test with — every user role in the app, plus an unauthenticated user.

## Rules

- Test in a production-like environment with masked or synthetic data only (control 28). — why: security testing copies and exposes data.
- The plan covers at least, per role: object-level authorisation (change ids in URLs/bodies → must get 403/404), privilege escalation (call admin APIs with a user token), session (logout/timeout/password change revoke tokens; concurrent sessions), input (XSS, SQLi, length limits), file upload (type, size, content), rate limiting and CAPTCHA, security headers and TLS, error messages and user enumeration. — why: these are the classes pentests most often find.
- IDOR checks are mandatory for every endpoint that takes an object id. — why: highest-impact, invisible to SAST.
- Each test case records: id, steps, expected, actual, pass/fail, tester, date, build version.
- Findings go to `findingTracker` with severity (CVSS), owner, due date; retest results are recorded.
- A release checklist line "Security UAT passed / exceptions approved by <name>" is required before production deploy.
- Third-party reports are stored with scope, dates, tester, and a remediation status table that is kept current.

## Implementation steps

1. Collect existing evidence: pentest/VAPT reports, live validation notes, QA security cases.
2. Settle the decisions.
3. Write `securityTestPlan` from the rule list, per role, mapped to the app's modules.
4. Prepare `testAccounts` per role and masked data in `testEnvironment`.
5. Run, record, raise findings, retest.
6. Add the sign-off line to `releaseChecklist`.

## Deliverable

```markdown
# Security UAT — <app> <version> — <date>
Environment: <UAT/pre-prod URL> · Data: masked/synthetic · Build: <commit>
| ID | Area | Role | Steps | Expected | Result | Tester |
|----|------|------|-------|----------|--------|--------|
| SEC-01 | IDOR | Employee | GET /api/employees/{otherId} | 403/404 | | |
| SEC-02 | Session | Employee | Logout, reuse old token | 401 | | |
| SEC-03 | Upload | Employee | Upload .html as .pdf | Rejected | | |
## Findings: <id, severity, ticket, status>
## Sign-off: <name, role, date, exceptions>
```

## Verify

- [ ] A security test plan exists covering every role and the rule list above.
- [ ] The latest release has a filled run sheet and a sign-off.
- [ ] The latest independent VAPT is within the agreed period, and its findings have a current status.
- [ ] Test environment data is masked/synthetic.

## Evidence for audit

- Test plan and the latest filled run sheet with sign-off.
- VAPT report(s) and remediation tracker with retest results.
- Release checklist showing the security sign-off.
