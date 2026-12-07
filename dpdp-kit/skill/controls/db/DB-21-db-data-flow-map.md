# Control DB-21: DB Data Flow Map (which tables and columns hold personal data, and where they go)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of ... security safeguards"; supports Rule 3(b) (notice itemises personal data) and s.8(7) erasure. A table-level PII map is an engineering interpretation of these.
**Type:** Process (DB inventory document, kept current)
**Bindings:** `piiTableMap`, `dbInventory`, `classificationScheme`, `dbConsumers`, `flowMapLocation`
**Related controls:** 27 Data flow map (app-wide flows — shared parts live there), DB-11 Data minimization, DB-12 Data deletion workflow, DB-10 PII masking in non-prod, DB-03 Least privilege access

## Requirement

What the law asks: appropriate technical and organisational measures (r.6(1)(g)); a notice that itemises the personal data processed (Rule 3(b)); erasure on request or when purpose ends (s.8(7)).
What the control means in the app: the DB team keeps a column-level map of every table that holds personal data
— what it is, its sensitivity, purpose, retention, protection (encrypted/masked), and every system that reads or
receives it (services, replicas, ETL, BI, exports, vendors). Other DB controls depend on this map: masking needs
the field list, deletion needs the tables, access review needs the sensitivity.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Granularity — Default: column level for PII tables, table level for the rest.
- `classificationScheme` — Default: Public / Internal / Personal / Sensitive personal (health, financial, government ID, children's data).
- Format and home — Default: a CSV or markdown register in the repo next to the app flow map (control 27), generated from schema + reviewed by hand; DB comments/tags as a secondary source.

## Rules

- Every schema in every production DB in `dbInventory` is covered; "not reviewed" tables are listed, not omitted.
- Each PII column records: table, column, data category, classification, purpose, source, retention, protection (encrypted/masked/plain), owner.
- Free-text, JSON/JSONB, BLOB/file and log tables are checked for embedded PII. — why: notes, payloads and uploads hide names and diagnoses.
- `dbConsumers` lists every reader of PII tables: services/DB users, read replicas, ETL/CDC, BI/reporting, exports, vendors (DB-23), backups.
- Copies of PII (denormalised tables, caches, audit/history tables, analytics warehouse) are mapped like originals.
- The map is updated in the same change that adds or alters a PII column (DB-24 schema change control).
- The map is reviewed at least quarterly with the access review (DB-06).

## Implementation steps

1. Export the schema of each DB (tables, columns, types, comments) from `dbInventory`.
2. Flag candidate PII columns by name/type and by sampling data (names, emails, phones, IDs, DOB, address, health, bank).
3. Confirm with the app team; fill purpose, retention and protection per column.
4. List `dbConsumers` from DB user grants, replication/CDC config, ETL jobs and BI connections.
5. Save `piiTableMap` at `flowMapLocation`; link it from control 27; add the update rule to the PR/schema change checklist.

## Deliverable

```sql
-- candidate PII columns (PostgreSQL; adapt to information_schema / ALL_TAB_COLUMNS / sys.columns)
SELECT table_schema, table_name, column_name, data_type FROM information_schema.columns
WHERE column_name ~* '(name|email|phone|mobile|dob|birth|address|pan|aadhaar|passport|account|ifsc|diagnos|claim|note)'
ORDER BY 1, 2, 3;
```

```markdown
# DB PII map — <db name> (<env>)
Table · Column · Data category · Classification · Purpose · Source · Retention · Protection · Consumers · Owner · Last reviewed
```

## Verify

- [ ] Every production DB and schema appears in the map.
- [ ] A sample of 10 tables picked at random from the live schema all match the map (no unmapped PII columns).
- [ ] Every PII table lists its consumers; DB user grants on it match the list.
- [ ] Last review date is within 3 months; recent PII schema changes appear in the map.

## Evidence for audit

- DB PII map with review dates and sign-off.
- Schema export used for the latest review.
- Link to the app-wide data flow map (control 27).
