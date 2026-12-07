# Control DB-14: DB Restore Testing (prove backups restore, every quarter)

**DPDP:** DPDP Rules 2025 r.6(1)(d) "reasonable measures for continued processing in the event of such confidentiality, integrity or availability of personal data being compromised as a result of destruction or loss of access to personal data or otherwise, including by way of data backups". Client sheet ref: Rule 6(d).
**Type:** Process (backup operations)
**Bindings:** `backupSource`, `restoreTarget`, `restoreRunbook`, `recoveryObjectives`, `restoreTestLog`
**Related controls:** DB-02 Encrypted backups, DB-15 Backup retention policy, DB-25 DR plan, DB-12 Data deletion workflow, DB-28 No prod PII in test

## Requirement

What the law asks: continued processing when data is lost or destroyed, including through backups (r.6(1)(d)).
What the control means in the app: a backup only counts if it restores. Every quarter, each production database
is restored from a real backup into an isolated environment, checked for completeness, and timed against the
agreed RPO/RTO. Failures are fixed and retested.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `recoveryObjectives` — RPO (max data loss) and RTO (max downtime) per database. Default: none — ask the business owner; record them, then test against them.
- Where the restore lands — Default: a temporary, isolated instance in the production account/VPC, deleted after the test, because the backup contains real PII (DB-28).
- Test depth — Default: full restore quarterly + point-in-time restore yearly; a single-table restore once a year.

## Rules

- Each production DB with personal data has a successful restore test at least every quarter. — why: untested backups fail when needed.
- Restore from the actual backup chain (snapshot, RMAN, native `.bak`, WAL/PITR, cross-region copy), not from a live replica.
- NEVER restore production backups into dev/QA/UAT for a test; the target has production-grade access control and is destroyed afterwards (DB-28).
- Encrypted backups are restored with the real key path, proving key access works (DB-02).
- Validate: schema present, row counts within tolerance of source at backup time, latest transaction time ≥ RPO target, app smoke query works.
- Measure elapsed time from start to usable DB and compare with RTO.
- Data deleted after the backup was taken is re-deleted before any restored DB returns to service (replay `deletionLog`, DB-12).
- Each test is recorded in `restoreTestLog`; failures get a ticket and a retest within 30 days.

## Implementation steps

1. List each `backupSource` with type, schedule, location and key.
2. Agree `recoveryObjectives` per database.
3. Write `restoreRunbook` per engine (steps, commands, validation queries, teardown).
4. Run the test into `restoreTarget`; record results; tear down.
5. Schedule quarterly runs (calendar or automation); review results in the DBA review.

## Deliverable

```bash
# AWS RDS (shape) — restore latest automated snapshot to isolated test instance, validate, delete
aws rds restore-db-instance-from-db-snapshot --db-instance-identifier restore-test-$(date +%Y%m%d) \
  --db-snapshot-identifier "$SNAP" --db-subnet-group-name prod-isolated --vpc-security-group-ids "$SG_RESTORE_ONLY"
psql "$RESTORE_URL" -c "select count(*) from employee; select max(updated_at) from audit_event;"
aws rds delete-db-instance --db-instance-identifier restore-test-... --skip-final-snapshot
```

```text
# Oracle RMAN: validate without restoring, then full restore to test host quarterly
RMAN> RESTORE DATABASE VALIDATE;  RMAN> RESTORE ARCHIVELOG ALL VALIDATE;
# SQL Server
RESTORE VERIFYONLY FROM DISK='\\backup\app_full.bak' WITH CHECKSUM;
```

```markdown
# Restore test record
Date · DB · Backup used (id, time) · Target · Start/End · RTO met? · RPO met? · Row-count check · Smoke query · Deletions replayed · Teardown done · Tester · Issues/ticket
```

## Verify

- [ ] Restore test log shows a pass for every production DB in each of the last 4 quarters (or since the control started).
- [ ] Measured times meet the recorded RTO/RPO, or a ticket exists.
- [ ] Restore targets were in the production boundary and deleted afterwards.

## Evidence for audit

- Recovery objectives per database, approved by the business owner.
- Restore runbooks.
- Quarterly restore test records with validation output.
