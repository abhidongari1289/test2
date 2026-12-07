# Control 28: Mask PII (no production personal data in UAT / test)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "obfuscation, masking or the use of virtual tokens" and r.6(1)(g). Client sheet title: "No Prod Data in UAT".
**Type:** Process (data handling for non-production environments)
**Bindings:** `nonProdEnvironments`, `piiFieldList`, `maskingTool`, `seedDataSource`, `refreshProcedure`
**Related controls:** 24 Security UAT, 27 Data flow map; runtime masking in API responses/UI is a separate concern (r.6(1)(a)), not this control

## Requirement

What the law asks: secure personal data through encryption, obfuscation or masking (r.6(1)(a)).
What the control means in the app: dev, QA, UAT, demo and pre-prod environments contain no real personal data.
They use synthetic data, or a copy of production that has been irreversibly masked BEFORE it leaves the
production boundary. Note: this control is about test environments. Masking data on screen for users is not it.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Synthetic vs masked copy — Default: synthetic seed data for dev/QA; masked prod copy only for pre-prod performance/migration testing.
- Which environments may receive a masked copy, and who approves a refresh — Default: pre-prod only, approved by the data owner.
- Pre-prod with real data (e.g. client acceptance on live-like data) — if the business requires it, treat that environment as production for every control and record the exception.

## Rules

- NEVER restore a raw production dump into a non-production environment. — why: non-prod has weaker access control, logging and more people.
- Masking runs inside the production boundary; only the masked output is moved. — why: masking after the copy means real data already left.
- Mask every field in `piiFieldList` (from the data-flow map, control 27): names, emails, phones, DOB, government IDs, addresses, bank details, health/claim data, free-text notes, uploaded documents.
- Masking is irreversible (no reversible encoding) and keeps format and referential integrity (same input → same masked value across tables, valid email/phone format). — why: tests still need joins and validators to pass.
- Free text and files are replaced, not partially masked. — why: names and diagnoses hide inside notes and PDFs.
- Encrypted PII columns: re-encrypt masked values with a non-prod key; never share production encryption keys with non-prod.
- Non-prod integrations point to vendor sandboxes; no real emails/SMS to real people (allow-list or sink).
- Non-prod logs, backups and analytics follow the same rule.
- Each refresh is recorded: date, source, masking version, approver, row counts, verification sample.

## Implementation steps

1. List `nonProdEnvironments` and how each was populated; check DB names, refresh scripts, and backups.
2. Build `piiFieldList` from control 27.
3. Choose and configure `maskingTool` (SQL masking script, pg_anonymizer, Tonic, custom job) or `seedDataSource` (factories/fixtures).
4. Write `refreshProcedure` and run it once; verify with samples.
5. Point integrations to sandboxes; set outbound email/SMS allow-lists.

## Deliverable

```sql
-- masking step (shape) — runs on a prod snapshot INSIDE prod account; deterministic, format-preserving
UPDATE employee SET
  full_name = 'Employee ' || id,
  email     = 'user' || id || '@example.test',
  phone     = '9' || lpad((id % 1000000000)::text, 9, '0'),
  dob       = date '1990-01-01' + (id % 9000);
UPDATE claim SET notes = NULL, diagnosis = 'MASKED';
```

```markdown
# Non-prod data refresh record
Date · Source snapshot · Masking script version · Approver · Tables/rows · Sample check (10 rows, no real values) · Done by
```

## Verify

- [ ] Sample 20 random rows per PII table in each non-prod env: no real-looking personal data.
- [ ] No non-prod environment has production encryption keys or credentials.
- [ ] Non-prod email/SMS go to a sink or allow-list only.
- [ ] Every refresh has a record with approver.

## Evidence for audit

- Masking script/tool config with version.
- Refresh records with sample checks.
- Statement of which environments hold synthetic vs masked data.
