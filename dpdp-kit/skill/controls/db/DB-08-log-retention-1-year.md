# Control DB-08: DB Log Retention 1 Year (keep database logs for at least 12 months)

**DPDP:** DPDP Rules 2025 r.6(1)(e) "retain such logs and personal data for a period of one year for the purposes of detection of any unauthorised access, its investigation and remediation"; Rule 8 minimum one-year retention of logs and traffic data. Client sheet ref: Rule 6(e).
**Type:** Infra (log storage)
**Bindings:** `dbLogSources`, `logArchiveStore`, `retentionPolicy`, `logIntegrityControl`, `logAccessPolicy`
**Related controls:** DB-07 DB audit logging, DB-09 Forward logs to SIEM, DB-15 Backup retention policy, DB-26 Credentials in vault

## Requirement

What the law asks: keep logs for one year so unauthorised access can be detected, investigated and remediated (r.6(1)(e)).
What the control means in the app: every database log that records access to personal data (audit trail,
authentication/connection logs, DDL/privilege changes) is kept for at least 365 days, cannot be altered or
deleted early by the people it records, and can be searched for any date in that window.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Where logs are kept long term — SIEM hot storage vs object storage archive. Default: 90 days searchable in SIEM (DB-09), full 12+ months in object storage with immutability, because SIEM storage is expensive.
- Retention period — Default: 400 days (12 months plus buffer for late investigations); longer only if another law or contract requires it.
- Which logs are in scope — Default: DB audit trail, login success/failure, privilege/DDL changes, error log. Slow-query logs (DB-27) only if they contain bind values.

## Rules

- Database audit and access logs are retained for at least 365 days from creation. — why: r.6(1)(e) is a floor, not a target.
- Logs leave the database host; NEVER rely on local DB log files or the default RDS/managed log window (often 1-7 days) for retention.
- Archive storage is write-once or delete-protected (S3 Object Lock / Azure immutable blob / WORM), retention lock not shorter than the policy.
- DBAs and application teams NEVER have delete rights on the log archive. — why: DBAs are among the people the logs record.
- Logs are encrypted at rest and in transit (DB-01, DB-20).
- Logs that contain personal data (bind values, query text) are themselves access-restricted and deleted after the retention period, not kept forever.
- Retention is set as code/policy (lifecycle rule), not a manual clean-up task.
- A gap in log collection (agent down, export failed) raises an alert within 24 hours.

## Implementation steps

1. List `dbLogSources` per database (from DB-07) and where each is written today.
2. Configure export from each source (CloudWatch Logs export, Oracle unified audit → syslog, SQL Server Audit file → collector, pgaudit → log shipper).
3. Create `logArchiveStore` with encryption, Object Lock and a lifecycle rule matching `retentionPolicy`.
4. Set `logAccessPolicy`: Security read, Security admin manages lifecycle, no delete for DBA/app roles.
5. Add a gap alert and run the retrieval test under Verify.

## Deliverable

```hcl
# Terraform (shape) — RDS PostgreSQL logs to CloudWatch, then to locked S3
resource "aws_db_instance" "main" { enabled_cloudwatch_logs_exports = ["postgresql"] }
resource "aws_cloudwatch_log_group" "db" { name = "/aws/rds/instance/main/postgresql" retention_in_days = 400 kms_key_id = var.log_kms }
resource "aws_s3_bucket_object_lock_configuration" "db_logs" {
  bucket = aws_s3_bucket.db_logs.id
  rule { default_retention { mode = "COMPLIANCE" days = 400 } }
}
```

```sql
-- Oracle: keep unified audit trail in DB only until exported, never purge un-exported rows
EXEC DBMS_AUDIT_MGMT.SET_LAST_ARCHIVE_TIMESTAMP(DBMS_AUDIT_MGMT.AUDIT_TRAIL_UNIFIED, SYSTIMESTAMP - 1);
-- SQL Server: audit to file, collected by the log shipper; MAX_ROLLOVER_FILES sized for shipping lag
CREATE SERVER AUDIT DpdpAudit TO FILE (FILEPATH = 'D:\Audit\', MAXSIZE = 256 MB, MAX_ROLLOVER_FILES = 50);
```

## Verify

- [ ] Retrieve a DB login event and a PII-table SELECT event from 11-12 months ago (or the oldest available, with dated plan to reach 12).
- [ ] Archive bucket/container shows retention lock ≥ 365 days; delete attempt by a DBA role is refused.
- [ ] Every production database in the inventory appears as a source in the archive in the last 24 hours.
- [ ] Gap alert fires when a shipper is stopped (test once).

## Evidence for audit

- Retention policy document with period and scope.
- Lifecycle / Object Lock configuration export.
- Sample retrieval of a 12-month-old event with date of the test.
- Access policy showing no delete rights for DBA/app roles.
