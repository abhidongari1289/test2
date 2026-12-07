# Control DB-22: Legacy DB Cleanup (no unsupported or forgotten databases holding personal data)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of such security safeguards"; Act s.8(7) erase personal data once the purpose is no longer served. Retiring unsupported engines is an engineering interpretation of these.
**Type:** Process (database estate inventory, upgrades, decommissioning)
**Bindings:** `dbInventory`, `supportedVersionPolicy`, `upgradePlan`, `decommissionProcedure`, `legacyDataOwner`
**Related controls:** DB-16 Patch compliance, DB-17 DB hardening, DB-21 DB data flow map, DB-12 Data deletion workflow, DB-13 Archival policy, DB-15 Backup retention policy

## Requirement

What the law asks: security safeguards that are actually effective (r.6(1)(g)), and erasure of personal data once its purpose ends (s.8(7)).
What the control means in the app: every database instance, schema and snapshot that holds personal data is known,
owned, and runs a vendor-supported version. Old databases, replicas, migration copies and "temp" schemas that no
longer serve a purpose are erased or archived under DB-13, not left running unpatched and unmonitored.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Supported-version policy — Default: vendor-supported major version only (Oracle Premier/Extended Support, SQL Server mainstream/extended support, PostgreSQL/MySQL community EOL dates, RDS standard support — not RDS Extended Support as a long-term plan).
- Fate of each legacy DB with personal data — options: migrate and delete / archive under DB-13 / delete. Default: migrate needed data, then delete, because archives still carry all the security obligations.
- Who signs off a decommission — Default: data owner + DBA, recorded.

## Rules

- Every DB instance, schema, snapshot and long-lived export holding personal data is in `dbInventory` with owner, engine/version, environment, purpose and EOL date. — why: unknown databases are never patched, audited or erased.
- No production or non-prod DB with personal data runs a version past vendor end-of-support. — why: no security patches means DB-16 cannot be met.
- Upgrades are planned at least 6 months before EOL in `upgradePlan`; exceptions have a dated risk acceptance.
- A DB with no current purpose is decommissioned: final backup only if DB-13/DB-15 require it, then instance, replicas, snapshots, users, DNS and firewall rules removed.
- NEVER keep a legacy DB "just in case" with live credentials and network access. — why: it is the easiest breach path.
- Decommissioning erases data the purpose no longer needs (s.8(7)); retained archives follow DB-13 with an end date.
- Old migration copies (`*_old`, `*_bak`, `*_2023`) and orphan schemas in live DBs count as legacy data.

## Implementation steps

1. Build `dbInventory` from the cloud console/CLI, CMDB, IaC and connection strings (DB-21 helps).
2. Mark each entry: supported / near EOL / unsupported / no purpose.
3. For each unsupported DB, write an `upgradePlan` entry (target version, test plan, date).
4. For each DB with no purpose, run `decommissionProcedure` with `legacyDataOwner` sign-off.
5. Review the inventory quarterly with DB-06.

## Deliverable

```bash
# AWS RDS: list engines and versions to compare against EOL dates
aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,Engine,EngineVersion,TagList]' --output table
aws rds describe-db-snapshots --snapshot-type manual --query 'DBSnapshots[].[DBSnapshotIdentifier,SnapshotCreateTime]'
```

```sql
-- versions in place:  Oracle: SELECT banner FROM v$version;   SQL Server: SELECT @@VERSION;
-- PostgreSQL: SELECT version();   MySQL: SELECT VERSION();
-- legacy tables in a live DB (PostgreSQL shape)
SELECT schemaname, relname, n_live_tup FROM pg_stat_user_tables
WHERE relname ~ '(_old|_bak|_backup|_tmp|_\d{4})$' ORDER BY n_live_tup DESC;
```

```markdown
# DB inventory
Instance · Env · Engine/version · EOL date · Holds PII (Y/N) · Owner · Purpose · Status (keep/upgrade/archive/delete) · Target date

# Decommission record
DB · Reason · Final backup (Y/N, retention end) · Data owner approval · Removed: instance/replicas/snapshots/users/DNS/SG · Date · Done by
```

## Verify

- [ ] Inventory matches the cloud account and IaC (no instance in one and not the other).
- [ ] No inventoried DB with personal data is past vendor end-of-support, or each has a dated risk acceptance.
- [ ] Decommissioned DBs have no remaining snapshots, users or network rules.
- [ ] No `_old`/`_bak` tables with personal data in live DBs without a DB-13 entry.

## Evidence for audit

- DB inventory with versions and EOL dates, reviewed date.
- Upgrade plan and completed upgrade records.
- Decommission records with approvals.
