# Control 22: Enable SAST (static code scanning on every change)

**DPDP:** DPDP Rules 2025 r.6(1)(g) — general clause; SAST is an engineering interpretation, not named in the Rules.
**Type:** Process (CI)
**Bindings:** `ciSystem`, `sastTool`, `sastConfig`, `findingTracker`, `securityRulesSkill`
**Related controls:** 21 Secure SDLC, 23 Vulnerability scans, 24 Security UAT

## Requirement

What the law asks: technical measures that make security safeguards effective (r.6(1)(g)).
What the control means in the app: every pull request and every release build is scanned for insecure code
patterns; high and critical findings block the merge; every open finding has an owner and a decision.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Tool — reuse what the organisation already licenses (e.g. SonarQube, FlyingDuck, Semgrep, CodeQL). Default: Semgrep or CodeQL if nothing exists, because both run in CI without a server.
- Blocking threshold — Default: block on high/critical new findings; report medium/low.
- Baseline — scan only new code on PRs, or the whole repo. Default: whole repo on the default branch nightly, diff on PRs.
- Where findings are tracked — Default: the team's issue tracker, one ticket per rule per file group.

## Rules

- SAST runs automatically in CI on every PR and on the release branch; a manual or one-off scan does not satisfy this control. — why: a report from months ago says nothing about today's code.
- The scan is active in EVERY environment pipeline that builds deployable code, not commented out. — why: a stage that is commented out is invisible in a pipeline review.
- High/critical findings fail the build. Suppressions require an inline reason and reviewer approval (e.g. `// nosemgrep: <rule> — <reason>`).
- Suppression comments that only hide a real issue from the scanner (e.g. a secret marked "ignore") are themselves findings.
- Scanner credentials come from the CI secret store (control 26), never the pipeline file.
- Pin the scanner image/action to an exact version, not `latest` (security-rules 14).
- Results are stored per run (artifact or dashboard) and every open high/critical has a ticket with an owner. — why: auditors ask "what did you do about it", not "did you scan".
- Fix the class of issue at the source: map recurring findings to `security-rules` categories so new code avoids them.

## Implementation steps

1. Find existing SAST: CI stages (including commented-out ones), tool configs, old reports.
2. Settle the decisions.
3. Add one SAST step to the shared security gate (control 21) and enable it in every pipeline.
4. Configure the threshold and suppression format in `sastConfig`.
5. Triage the current baseline into `findingTracker`.

## Deliverable

```yaml
# CI step (shape; adapt to the project's CI and tool)
- name: SAST
  run: semgrep scan --config auto --error --severity ERROR   # fails on high
  env:
    SEMGREP_APP_TOKEN: ${{ secrets.SEMGREP_APP_TOKEN }}       # from CI secret store
```

```groovy
// Jenkins: the stage must be live in each environment's Jenkinsfile, not commented out
stage('SAST') { steps { withSonarQubeEnv('<server>') { sh '<scanner> -Dsonar.qualitygate.wait=true' } } }
```

## Verify

- [ ] A PR introducing a known high-severity pattern (e.g. `eval(userInput)`) fails CI.
- [ ] Every deployable pipeline contains a live SAST step (grep the CI files, including Jenkinsfiles).
- [ ] No scanner token is literal in any CI file.
- [ ] Every open high/critical finding has a ticket and owner.

## Evidence for audit

- Latest CI SAST run link/report with date and commit.
- Finding tracker export (open/closed counts, owners).
- Suppression list with reasons.
