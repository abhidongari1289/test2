# Control DB-28: No Prod PII in Test (guardrails that stop production personal data reaching test databases)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of such security safeguards", r.6(1)(b) access control and r.6(1)(a) masking.
**Type:** Infra (account, network and key separation) + Process (detection, exceptions)
**Bindings:** `prodAccount`, `nonProdAccounts`, `snapshotSharingPolicy`, `prodKmsKeys`, `piiDetectionScan`, `nonProdDbList`
**Related controls:** 28 Mask PII (policy for non-prod data), DB-10 PII masking in non-prod (how the masking job runs), DB-02 Encrypted backups, DB-03 Least privilege access, DB-26 Credentials in vault

## Requirement

What the law asks: safeguards that are effective in practice (r.6(1)(g)), access control (r.6(1)(b)) and masking (r.6(1)(a)).
What the control means in the app: control 28 says test environments use synthetic or masked data, and DB-10 builds
the masking job. This control makes the unsafe path impossible or visible: a raw production snapshot, dump or
replica cannot be restored into dev/QA/UAT, prod credentials and keys do not work there, and a regular scan
catches real PII if it arrives anyway.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Separation level — Default: separate cloud accounts/subscriptions for prod and non-prod; separate VPCs at minimum.
- Who may export from prod — Default: only the DB-10 masking pipeline identity; DBAs via break-glass with a record.
- Detection method — Default: monthly sampled scan of non-prod DBs for real-looking PII (email domains other than test domains, valid phone/PAN/Aadhaar patterns, known prod IDs).

## Rules

- Prod and non-prod live in separate accounts/networks; no network route from non-prod to prod DBs. — why: no route, no direct copy.
- Raw prod snapshots are NEVER shared to non-prod accounts (`snapshotSharingPolicy`); only snapshots produced by the DB-10 masking pipeline may be.
- Prod data is encrypted with `prodKmsKeys` whose key policy denies non-prod principals. — why: even a leaked snapshot cannot be restored.
- No prod DB credential, connection string or secret is present in non-prod config or secret stores (DB-26).
- `pg_dump`/`expdp`/`bcp`/`mysqldump` against prod is allowed only for the masking pipeline and break-glass identities (DB-03); usage is audited (DB-07).
- `piiDetectionScan` runs on every DB in `nonProdDbList`; a hit is treated as a possible breach and the data is removed.
- Developers and QA have no read access to prod DBs by default; support access is time-bound and logged.
- Any exception (e.g. client UAT on live data) is approved, time-bound, and that environment is treated as production.

## Implementation steps

1. List `nonProdDbList` and how each was last populated.
2. Check account/network separation and remove prod→non-prod routes.
3. Lock `snapshotSharingPolicy` and `prodKmsKeys` policies (SCP/Azure Policy/org policy where available).
4. Remove prod credentials from non-prod; restrict export privileges.
5. Schedule `piiDetectionScan` and record results.

## Deliverable

```json
// AWS KMS key policy statement (shape) — prod key unusable outside prod account
{ "Sid": "DenyNonProd", "Effect": "Deny", "Principal": "*", "Action": "kms:*", "Resource": "*",
  "Condition": { "StringNotEquals": { "aws:PrincipalAccount": "<prodAccountId>" } } }
```

```sql
-- non-prod PII detection sample (PostgreSQL shape); expect zero rows
SELECT 'email' rule, count(*) FROM employee WHERE email !~* '@(example\.test|test\.local)$'
UNION ALL SELECT 'pan', count(*) FROM employee WHERE pan ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'
UNION ALL SELECT 'known_prod_id', count(*) FROM employee e JOIN prod_id_sample p ON p.id = e.external_id;
```

```markdown
# Non-prod PII scan record
Date · Environment · DBs scanned · Rules used · Hits · Action taken · Done by
```

## Verify

- [ ] No raw prod snapshot is shared with or present in a non-prod account.
- [ ] Restoring a prod snapshot in non-prod fails on KMS permissions.
- [ ] Non-prod secret stores and config contain no prod DB endpoints or credentials.
- [ ] Latest PII scan of each non-prod DB shows no hits, or hits were removed and recorded.

## Evidence for audit

- Account/network separation diagram.
- KMS key policy and snapshot sharing policy exports.
- PII scan records and exception approvals.
