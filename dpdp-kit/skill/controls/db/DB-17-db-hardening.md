# Control DB-17: DB Hardening (CIS baseline applied to every database)

**DPDP:** DPDP Rules 2025 r.6(1)(g) "appropriate technical and organisational measures to ensure effective observance of ... security safeguards"; Act s.8(5). Using the CIS Benchmark is an engineering interpretation of these.
**Type:** Infra (DB engine and host configuration)
**Bindings:** `dbInventory`, `hardeningBaseline`, `configScanner`, `parameterGroup`, `exceptionRegister`
**Related controls:** DB-16 Patch compliance, DB-03 Least privilege access, DB-07 DB audit logging, DB-19 No internet exposure, DB-20 TLS for DB connections

## Requirement

What the law asks: reasonable security safeguards (s.8(5)) and appropriate technical measures (r.6(1)(g)).
What the control means in the app: every database is configured against a published baseline (CIS Benchmark for
Oracle, SQL Server, PostgreSQL, MySQL, and the host OS), with default accounts, sample schemas and unused features
removed. Deviations are written down; the configuration is checked regularly, not set once and forgotten.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Baseline — Default: CIS Benchmark Level 1 for the engine and OS version in use; Level 2 only for DBs holding sensitive data (health, financial, government IDs).
- Scanner — options: CIS-CAT, AWS Security Hub / Config rules, Microsoft Defender for SQL, `pgaudit`-style scripts, Prowler. Default: the cloud provider's native checks plus a CIS SQL script per engine.
- Managed DBs — CIS items the provider controls (OS, file permissions) are marked "provider responsibility", not skipped silently.

## Rules

- Default and sample accounts are locked or dropped (Oracle `SCOTT`, `HR` sample schemas; SQL Server `sa` disabled/renamed; MySQL anonymous users and `test` DB; PostgreSQL `trust` auth). — why: default credentials are the first thing attackers try.
- Authentication uses strong methods only (PostgreSQL `scram-sha-256`, never `trust`/`password`/`md5` in `pg_hba.conf`; SQL Server Windows/Entra auth where possible).
- `PUBLIC` holds no privileges on application schemas; dangerous packages/procedures are revoked (Oracle `UTL_FILE`, `UTL_HTTP`, `DBMS_JAVA` from PUBLIC; SQL Server `xp_cmdshell` off).
- Unused features, extensions and listeners are disabled (CLR, OLE automation, remote access, unused PostgreSQL extensions).
- Password policy applies to DB accounts: lockout, complexity, expiry for human accounts (DB-04).
- Audit logging is on (DB-07) and TLS is required (DB-20) — both are part of the baseline.
- DB configuration is in code (`parameterGroup`, Ansible, IaC), so drift is detectable.
- Every baseline item not met is in `exceptionRegister` with reason, risk and owner.

## Implementation steps

1. For each instance in `dbInventory`, pick the matching CIS Benchmark version.
2. Run `configScanner` and record the baseline score.
3. Fix failed items through `parameterGroup` / config management; re-scan.
4. Log the remaining items in `exceptionRegister`.
5. Schedule the scan (monthly and after every upgrade).

## Deliverable

```hcl
# AWS RDS PostgreSQL parameter group (shape)
resource "aws_db_parameter_group" "pg" {
  family = "postgres16"
  parameter { name = "rds.force_ssl"              value = "1" }
  parameter { name = "password_encryption"        value = "scram-sha-256" }
  parameter { name = "log_connections"            value = "1" }
  parameter { name = "shared_preload_libraries"   value = "pgaudit" apply_method = "pending-reboot" }
}
```

```sql
-- spot checks
SELECT rolname FROM pg_roles WHERE rolcanlogin AND rolpassword IS NULL;           -- PostgreSQL: login without password
SELECT name, is_disabled FROM sys.sql_logins WHERE name = 'sa';                     -- SQL Server
SELECT username, account_status FROM dba_users WHERE oracle_maintained = 'N' AND username IN ('SCOTT','HR');  -- Oracle
```

## Verify

- [ ] CIS scan run in the last 30 days for every production DB; score recorded.
- [ ] No default/sample account is open; no `trust` entries in `pg_hba.conf`; `xp_cmdshell` off.
- [ ] Every failed item is fixed or listed in `exceptionRegister`.
- [ ] DB config is held in code; a drift check shows no manual changes.

## Evidence for audit

- CIS scan reports (before/after) per instance with dates.
- Parameter group / config management files.
- Exception register signed by the DBA lead.
