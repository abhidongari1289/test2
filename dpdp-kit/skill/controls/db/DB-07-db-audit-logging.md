# Control DB-07: DB Audit Logging (record who did what in the database)

**DPDP:** DPDP Rules 2025 r.6(1)(c) "appropriate logs, monitoring and review" for visibility on access to personal data
**Type:** Infra (database audit configuration)
**Bindings:** `auditMechanism`, `auditPolicy`, `auditDestination`, `piiTables`, `privilegedAccounts`
**Related controls:** DB-04 Unique DBA accounts, DB-08 Log retention 1 year, DB-09 Forward logs to SIEM, DB-27 Performance logging

## Requirement

What the law asks: visibility on the accessing of personal data through logs, monitoring and review, so
unauthorised access can be detected, investigated and remediated (r.6(1)(c)).
What the control means in the app: the database records logins (success and failure), privilege and schema
changes, all actions by admin/human accounts, and access to PII tables, with who, when, from where and what.
The records leave the database host so a DB admin cannot quietly erase them.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `auditMechanism` — Oracle Unified Auditing, SQL Server Audit, `pgaudit` (PostgreSQL/RDS), MySQL/MariaDB audit plugin, or a DB activity monitor (AWS Database Activity Streams, Imperva). Default: the engine's native audit.
- "Record all DB actions" scope — full statement logging of the application account is costly and may itself capture PII values. Default: all statements by human/admin accounts; DDL, DCL and logins for everyone; SELECT/DML on `piiTables` by non-application accounts; application access is logged at the app layer.
- Bind parameters in logs — Default: off (`pgaudit.log_parameter = off`). — why: parameters carry PII into logs.

## Rules

- Audit MUST cover: logins and failed logins, role/grant/user changes, DDL, audit configuration changes, all statements by `privilegedAccounts` and human accounts, and access to `piiTables` outside the app account.
- Each record includes database user, OS/client user where available, client IP/host, timestamp (UTC or with zone), object, action and outcome.
- Logs are written to `auditDestination` outside the DB host (CloudWatch, SIEM, separate audit server) in near real time (DB-09). — why: local audit tables can be purged by the DBA being audited.
- Disabling or changing audit is itself audited and alerts Security.
- Logs do not contain PII values or secrets; do not log bind parameters or full result sets.
- Clocks on DB hosts are NTP-synced. — why: investigations correlate DB, app and network logs.
- Audit volume is monitored; dropped or failed audit writes alert.

## Implementation steps

1. Confirm `privilegedAccounts` (DB-04) and `piiTables` (DB-21).
2. Enable `auditMechanism`; write `auditPolicy` matching the Rules.
3. Route records to `auditDestination`; set retention (DB-08) and forwarding (DB-09).
4. Generate test events (failed login, grant, PII select by a DBA) and confirm they arrive with all fields.
5. Measure performance impact in pre-prod before production.

## Deliverable

```sql
-- PostgreSQL / RDS (parameter group: shared_preload_libraries = pgaudit, log_connections = 1, log_disconnections = 1)
CREATE EXTENSION pgaudit;
ALTER SYSTEM SET pgaudit.log = 'ddl, role';           -- everyone
ALTER ROLE dba_admin SET pgaudit.log = 'all';          -- human/admin accounts: everything
ALTER SYSTEM SET pgaudit.log_parameter = off;
-- Oracle Unified Auditing
CREATE AUDIT POLICY dpdp_pii ACTIONS SELECT, INSERT, UPDATE, DELETE ON app.employee, ALL ON app.claim;
AUDIT POLICY dpdp_pii EXCEPT app_user;  AUDIT POLICY ORA_LOGON_FAILURES;  AUDIT POLICY ORA_SECURECONFIG;
-- SQL Server
CREATE SERVER AUDIT DpdpAudit TO APPLICATION_LOG; ALTER SERVER AUDIT DpdpAudit WITH (STATE = ON);
CREATE SERVER AUDIT SPECIFICATION DpdpSrv FOR SERVER AUDIT DpdpAudit
  ADD (FAILED_LOGIN_GROUP), ADD (SUCCESSFUL_LOGIN_GROUP), ADD (SERVER_ROLE_MEMBER_CHANGE_GROUP), ADD (AUDIT_CHANGE_GROUP) WITH (STATE = ON);
```

## Verify

- [ ] A failed login, a `GRANT`, a `CREATE TABLE` and a DBA `SELECT` on a PII table each appear in `auditDestination` within 5 minutes with user, IP, time and object.
- [ ] Turning audit off (in pre-prod) raises an alert.
- [ ] Sample of 50 audit records contains no PII values or passwords.
- [ ] RDS: log exports to CloudWatch enabled (`EnabledCloudwatchLogsExports` includes `postgresql`).

## Evidence for audit

- Audit policy configuration per database.
- Test-event records showing required fields.
- Alert rule for audit configuration changes.
