# Control DB-15: Backup Retention Policy (how long DB backups are kept, and when they expire)

**DPDP:** DPDP Rules 2025 r.6(1)(d) "reasonable measures for continued processing ... including by way of data backups", balanced against Act s.8(7) and Rule 8 (erase when the purpose is served).
**Type:** Process (backup configuration and policy)
**Bindings:** `backupSystem`, `backupRetentionPolicy`, `backupInventory`, `erasureReplayLog`, `retentionOwner`
**Related controls:** DB-02 Encrypted backups, DB-12 Data deletion workflow, DB-13 Archival policy, DB-14 Restore testing, DB-25 DR plan

## Requirement

What the law asks: keep personal data available through compromise or loss, including by backups (r.6(1)(d)), and erase it once the purpose is served or consent is withdrawn (s.8(7), Rule 8).
What the control means in the app: every database backup type (snapshots, automated backups, PITR logs, exports,
dumps) has a written retention period, is deleted automatically when it expires, and the team can explain how an
erased user's data is kept out of a restored system. No backup lives "forever" by default.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Retention per backup tier — Default: daily automated/PITR 35 days, weekly 3 months, monthly 12 months; no longer unless a law (tax, insurance/IRDAI) requires it, and then for named tables only.
- Erasure and backups — options: (a) let backups age out and re-apply erasures on restore / (b) rewrite backups. Default: (a), because backups are immutable; the erasure delay is bounded by the longest retention and stated in the privacy notice.
- Ad-hoc dumps (manual `pg_dump`, `expdp`, `.bak` copies) — Default: forbidden outside the backup system; if needed, 7-day expiry and logged.

## Rules

- Every backup type in `backupInventory` has a retention period and an owner; unknown backups are a finding.
- Expiry is enforced by the platform (RDS `backup_retention_period`, AWS Backup lifecycle, RMAN `RECOVERY WINDOW`, SQL Server maintenance cleanup), not by a person remembering.
- Retention is the shortest period that meets recovery needs and legal duties. — why: each extra month of backups is personal data that s.8(7) says should be gone.
- Erasures (DB-12) are recorded in `erasureReplayLog` (subject id, date, tables), kept at least as long as the longest backup retention.
- After any restore, the erasure replay runs BEFORE the restored DB serves traffic or is copied anywhere.
- Restored backups are NEVER used to recover data a user asked to erase.
- Manual snapshots and exports carry an expiry tag and are swept; no manual snapshot older than its tag.
- Logs needed for r.6(1)(e)/Rule 8 one-year retention are kept separately (DB-08), not by extending DB backups.
- Backup copies in other regions/accounts follow the same retention.

## Implementation steps

1. Build `backupInventory`: every automated backup, snapshot, PITR window, export bucket, cross-region copy, and old dump on servers/laptops/S3.
2. Settle the decisions; write `backupRetentionPolicy`.
3. Configure expiry in `backupSystem` for each tier; tag manual snapshots with `expires-on`.
4. Add `erasureReplayLog` writes to the deletion workflow (DB-12) and a replay script to the restore runbook (DB-14).
5. Delete backups already past the new retention, with a record.

## Deliverable

```hcl
# AWS (shape) — RDS automated backups + AWS Backup lifecycle
resource "aws_db_instance" "main" { backup_retention_period = 35 copy_tags_to_snapshot = true }
resource "aws_backup_plan" "db" {
  rule { rule_name = "monthly" schedule = "cron(0 2 1 * ? *)" target_vault_name = aws_backup_vault.db.name
         lifecycle { delete_after = 365 } }
}
```

```sql
-- Oracle RMAN: CONFIGURE RETENTION POLICY TO RECOVERY WINDOW OF 35 DAYS;  DELETE NOPROMPT OBSOLETE;
-- SQL Server: maintenance plan "Cleanup task" deleting .bak older than 35 days
-- after restore: replay erasures before opening to traffic
DELETE FROM employee WHERE id IN (SELECT subject_id FROM erasure_replay_log WHERE erased_at <= now());
```

```markdown
# Backup retention register
Backup type · System · Scope (DB/tables) · Frequency · Retention · Expiry enforced by · Region/account copies · Owner · Last reviewed
```

## Verify

- [ ] Every entry in `backupInventory` has a retention and an enforcing mechanism.
- [ ] No automated backup, snapshot or export older than its retention exists (list and sort by creation date).
- [ ] Restore runbook includes the erasure replay step; last restore test (DB-14) shows it ran.
- [ ] No ad-hoc dumps found on app servers, bastions or shared buckets.

## Evidence for audit

- Backup retention register signed by `retentionOwner`.
- Backup configuration export (IaC, RMAN config, console screenshot).
- Snapshot/backup listing with dates showing nothing past retention.
- Restore test record showing erasure replay.
