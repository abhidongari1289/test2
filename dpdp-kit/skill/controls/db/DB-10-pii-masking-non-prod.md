# Control DB-10: PII Masking in Non-Prod (the masking job that turns a prod copy into safe test data)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "obfuscation, masking or the use of virtual tokens" and r.6(1)(g) organisational measures. Client sheet ref: Rule 6(g).
**Type:** Process (database masking job)
**Bindings:** `piiColumnList`, `maskingTool`, `maskingRules`, `maskingRunEnv`, `maskingValidator`
**Related controls:** 28 Mask PII (policy for non-prod data — read first), DB-28 No prod PII in test (guardrails), DB-21 DB data flow map, DB-14 Restore testing

## Requirement

What the law asks: secure personal data through obfuscation or masking (r.6(1)(a)).
What the control means in the app: when a non-prod database needs production-shaped data, a repeatable,
versioned masking job transforms every PII column irreversibly inside the production boundary, keeps the
schema and joins working, and proves its own output contains no real values. Policy (which env may get a copy,
who approves) is in app control 28; this control is how the job is built and run.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Tool — Oracle Data Masking and Subsetting, SQL Server static data masking / custom T-SQL, PostgreSQL Anonymizer (`anon` extension), Tonic/Delphix, or plain SQL scripts. Default: versioned SQL scripts for one engine and < 100 PII columns; a tool beyond that.
- Where the job runs — Default: a temporary instance restored from snapshot in the production account, deleted after export.
- Subsetting — Default: mask the full copy; subset only if size forces it, keeping referential integrity.

## Rules

- `piiColumnList` covers every column marked PII in DB-21; a new PII column without a masking rule fails the job. — why: schema drift is how real data leaks into UAT.
- Masking is irreversible: NEVER reversible encryption, base64, or shifting characters.
- Deterministic where keys or joins depend on the value (same input → same output, salted hash with a non-prod-unknown salt).
- Format-preserving: emails stay valid emails at a reserved domain (`example.test`), phones stay valid length, dates stay plausible.
- Free-text, JSON/XML blobs and file/document columns are replaced or nulled, not partially masked.
- Encrypted columns are decrypted, masked and re-encrypted with a non-prod key inside `maskingRunEnv`.
- Also mask PII in audit/history tables, staging tables, materialised views and search indexes.
- Masking scripts are in source control and reviewed (DB-24); each run records script version.
- Output is validated by `maskingValidator` before export; failure stops the export.

## Implementation steps

1. Build `piiColumnList` from DB-21 (table, column, type, PII class, rule).
2. Write `maskingRules` per PII class (name, email, phone, ID, address, DOB, free text, file).
3. Implement in `maskingTool`; run in `maskingRunEnv` on a restored snapshot.
4. Run `maskingValidator`: schema check for unmasked PII columns + sample check + pattern scan.
5. Export masked snapshot to the target env (approval per app control 28); destroy the temporary instance.

## Deliverable

```sql
-- PostgreSQL Anonymizer (shape) — rules declared on columns, applied in place on the temp copy
CREATE EXTENSION anon; SELECT anon.init();
SECURITY LABEL FOR anon ON COLUMN employee.full_name IS 'MASKED WITH FUNCTION anon.fake_first_name() || '' '' || anon.fake_last_name()';
SECURITY LABEL FOR anon ON COLUMN employee.email     IS 'MASKED WITH VALUE ''user'' || id || ''@example.test''';
SECURITY LABEL FOR anon ON COLUMN employee.pan       IS 'MASKED WITH FUNCTION anon.partial(pan,0,''XXXXX'',0) || lpad((id % 10000)::text,4,''0'') || ''X''';
SECURITY LABEL FOR anon ON COLUMN claim.notes        IS 'MASKED WITH VALUE NULL';
SELECT anon.anonymize_database();
```

```sql
-- Validator (shape): fail if any value matches the real-data domain or a PII column lacks a rule
SELECT count(*) FROM employee WHERE email NOT LIKE '%@example.test';           -- must be 0
SELECT c.table_name, c.column_name FROM pii_column_list c LEFT JOIN masking_rule r USING (table_name, column_name)
WHERE r.rule IS NULL;                                                            -- must return no rows
```

## Verify

- [ ] Validator passes for the latest run; job log shows script version and run date.
- [ ] 20 random rows per PII table in the target env show no real-looking values.
- [ ] Joins used by core test flows return rows (referential integrity kept).
- [ ] Adding a test PII column without a rule makes the job fail.

## Evidence for audit

- `piiColumnList` with rule per column.
- Masking scripts/tool config with version history.
- Run log + validator output for each refresh.
