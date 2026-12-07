# Control NN: <Control name> (<one-phrase plain meaning>)

**DPDP:** <official Act section / DPDP Rules 2025 rule — not client summaries>
**Type:** Feature | Infra | Process
**Bindings:** `<bindingName>`, ...  (resolved in `.dpdp-kit/project-bindings.md`)
**Related controls:** <NN name, ...>

## Requirement

What the law asks: <quote or paraphrase the official text>
What the control means in the app: <2-3 lines; what must be true for a user or an auditor>

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- <open choice> — options: <a> / <b>. Default if the team has no preference: <a>, because <reason>.

## Rules

- <MUST / NEVER statement, one per line, testable.> — why: <half a line, only if not obvious>
- <Link to security-kit where relevant, e.g. "SQL: security-rules 07".>

## Implementation steps

1. <Ordered steps. Each names the binding it uses or the file it creates.>

<!-- Type = Feature: keep the two pattern sections, delete Deliverable. -->
## Correct pattern

```typescript
// shortest code that shows the rules applied
```

## Bad pattern

```typescript
// the mistake people actually make, with a BAD: comment
```

<!-- Type = Infra or Process: keep Deliverable, delete the two pattern sections. -->
## Deliverable

What to produce and where: <CI job / config snippet / document skeleton with headings>

```yaml
# minimal working skeleton
```

## Verify

- [ ] <check that proves a rule; one per line>

## Evidence for audit

- <artifact an auditor can be handed: screenshot, sample file, register row, CI run, signed doc>
