# Control DB-11: DB-Level Data Minimization (store only the personal data a stated purpose needs)

**DPDP:** Act s.6(1) consent "limited to such personal data as is necessary for such specified purpose"; Act s.8(7) erase when the purpose is no longer served; DPDP Rules 2025 r.3(b) notice itemises the personal data and its purpose. Applying this at column level is an engineering interpretation. Client sheet ref: Rule 3(b).
**Type:** Process (schema review)
**Bindings:** `piiColumnList`, `purposeRegister`, `privacyNotice`, `schemaRepo`, `columnRemovalProcedure`
**Related controls:** DB-21 DB data flow map, DB-24 Schema change control, DB-12 Data deletion workflow, 27 Data flow map

## Requirement

What the law asks: collect and process only the personal data necessary for the specified purpose, and tell the
person in the notice which data and why (s.6(1), r.3(b)).
What the control means in the app: every column holding personal data maps to a purpose listed in the privacy
notice. Columns with no purpose, no reader, or duplicated copies of PII are removed or reduced (e.g. store year
of birth or last 4 digits instead of the full value), and new PII columns cannot be added without a purpose.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Who confirms purpose per column — Default: product owner for the feature, with DPO sign-off for sensitive classes (IDs, health, financial).
- Unused column handling — drop vs null-out and keep column. Default: null-out and stop writes first, drop after one release, because rollback stays possible.
- Reduction options — e.g. hash for matching, truncate, derive (age band). Default: reduce only where the purpose still works; confirm with the feature owner.

## Rules

- Every PII column in `piiColumnList` has a purpose from `purposeRegister` that appears in `privacyNotice`. — why: r.3(b) requires the notice to itemise data and purpose.
- A PII column with no purpose, or no code path that reads it, is a finding.
- NEVER store full government IDs, card numbers or bank account numbers where a token, hash or last-4 meets the purpose.
- No duplicate copies of PII across tables "for convenience"; reference the source row instead. Denormalised copies need a recorded reason.
- Logging, audit, staging and export tables are in scope; they must not capture more PII than the source needs.
- New PII columns require a purpose entry in the migration review (DB-24).
- Removal clears the data from backups and replicas as they age out (DB-15); record the expected clear-out date.

## Implementation steps

1. Export `piiColumnList` from DB-21 with table, column, PII class, row count, non-null count.
2. For each column find readers in code (grep entity/field name) and the purpose in `purposeRegister`.
3. Mark each: keep / reduce / remove; get owner sign-off.
4. Apply via `columnRemovalProcedure`: stop writes → null-out → drop, as migrations in `schemaRepo`.
5. Update `privacyNotice` if a purpose or data item changes.

## Deliverable

```markdown
# PII column minimisation register
| Table.column | PII class | Purpose (notice ref) | Readers (code) | Decision | Owner sign-off | Done in migration |
|---|---|---|---|---|---|---|
| employee.aadhaar_no | Govt ID | KYC — notice §2.3 | kyc.service.ts | reduce → token + last 4 | PO + DPO | 2026xxxx_tokenise_aadhaar |
| employee.alt_phone  | Contact | none | none | remove | PO | 2026xxxx_drop_alt_phone |
```

```sql
-- Find candidate columns by name (shape, PostgreSQL); review each hit manually
SELECT table_schema, table_name, column_name FROM information_schema.columns
WHERE column_name ~* '(name|email|phone|mobile|dob|birth|address|pan|aadhaar|passport|account|ifsc|diagnos)';
```

## Verify

- [ ] Every PII column has a purpose and notice reference in the register.
- [ ] Columns marked "remove" no longer exist (or are null and unwritten) in production.
- [ ] Migration review checklist includes the purpose question; one recent PR shows it answered.

## Evidence for audit

- Minimisation register with sign-offs and dates.
- Migrations that removed/reduced columns.
- Privacy notice version matching the register.
