# Control DB-16: DB Patch Compliance (database engine and host OS patched on a schedule)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of ... security safeguards"; Act s.8(5) reasonable security safeguards. Patching is an engineering interpretation of these.
**Type:** Process (DBA patch cycle)
**Bindings:** `dbInventory`, `patchSource`, `patchWindow`, `patchRecord`, `vulnFeed`
**Related controls:** DB-17 DB hardening, DB-22 Legacy DB cleanup, DB-14 Restore testing, 23 Vulnerability scans

## Requirement

What the law asks: reasonable security safeguards to prevent a personal data breach (s.8(5)), backed by appropriate technical and organisational measures (r.6(1)(g)).
What the control means in the app: every database engine (Oracle, SQL Server, PostgreSQL, MySQL) and the OS under
it (Linux/Windows) runs a vendor-supported version and receives security patches within a defined time. The team
can show, per instance, the current version, the last patch date, and any patch that is overdue with a reason.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Patch timelines — Default: critical/actively exploited within 14 days, high within 30 days, others in the next quarterly cycle (Oracle CPU/RU quarterly, SQL Server CU monthly, PostgreSQL minor releases).
- Managed vs self-managed — on RDS/Azure SQL/Cloud SQL, use the provider's maintenance window with auto minor upgrade; self-managed hosts need an OS + DB patch runbook.
- Patch order — Default: dev → UAT → pre-prod → prod, with a soak of at least 3 days before prod for non-critical patches.

## Rules

- Every instance in `dbInventory` runs a version still in vendor support. — why: out-of-support engines get no security fixes (DB-22 for retirement).
- Security patches are applied within the agreed timelines; an overdue patch has a written exception with owner, compensating control and end date.
- Managed DBs have auto minor version upgrade on and a defined maintenance window.
- OS patches on DB hosts (kernel, OpenSSL, glibc) follow the same timelines as DB patches.
- A backup is taken and a rollback path is known before each production patch.
- Every patch run is logged in `patchRecord`: instance, from → to version, date, who, result.
- Advisories from `vulnFeed` (Oracle CPU, Microsoft MSRC, PostgreSQL security page, distro advisories) are reviewed at least monthly.

## Implementation steps

1. Build `dbInventory`: instance, engine, version, OS, environment, managed/self-managed, owner.
2. Compare each version against vendor support and the latest security patch level.
3. Settle timelines and `patchWindow`; configure managed DB maintenance settings.
4. Patch overdue instances in environment order; record each in `patchRecord`.
5. Subscribe the DBA team to `vulnFeed`; add a monthly review entry.

## Deliverable

```hcl
# AWS RDS (shape)
resource "aws_db_instance" "main" {
  auto_minor_version_upgrade = true
  maintenance_window         = "sun:20:00-sun:22:00"   # UTC; Monday 01:30 IST
}
```

```sql
-- current version / patch level per engine
SELECT version();                                                   -- PostgreSQL / MySQL
SELECT @@VERSION;                                                   -- SQL Server
SELECT patch_id, action, status, action_time FROM dba_registry_sqlpatch ORDER BY action_time DESC;  -- Oracle
```

```markdown
# DB patch register
Instance · Engine/version · OS/version · Env · Latest security patch available · Applied on · Days overdue · Exception (owner, end date)
```

## Verify

- [ ] Every instance in `dbInventory` is on a supported version.
- [ ] No critical/high DB or OS patch is past its timeline without an approved exception.
- [ ] Managed DBs show auto minor upgrade on and a maintenance window.
- [ ] `patchRecord` has an entry for each patch cycle in the last 12 months.

## Evidence for audit

- DB patch register with current versions and patch dates.
- Patch run records (change tickets, maintenance logs).
- Managed DB maintenance configuration export.
- Approved exceptions with compensating controls.
