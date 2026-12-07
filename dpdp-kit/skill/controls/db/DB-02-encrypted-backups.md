# Control DB-02: Encrypted DB Backups (every backup copy unreadable without the key)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "securing of personal data through encryption" and r.6(1)(d) backups for continued processing
**Type:** Infra (backup jobs, backup storage)
**Bindings:** `backupTool`, `backupStorage`, `backupKey`, `offsiteCopy`, `exportJobs`
**Related controls:** DB-01 TDE, DB-14 Restore testing, DB-15 Backup retention policy, DB-25 DR plan

## Requirement

What the law asks: encrypt personal data (r.6(1)(a)) and keep backups so processing can continue after a
compromise (r.6(1)(d)).
What the control means in the app: every copy of the database outside the live instance (RMAN/native backups,
cloud snapshots, logical dumps, archived logs, cross-region and offsite copies) is encrypted, stored in a
restricted location, and restorable only by people and roles that hold the key.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Backup key — same KMS key as the DB vs a separate backup key. Default: separate key in the backup account/vault, so a compromised DB role cannot read backups.
- Offsite / cross-region copies — Default: one encrypted copy in another region or account (feeds DB-25).
- Ad-hoc dumps (`pg_dump`, `mysqldump`, `expdp`) — Default: forbidden on laptops; allowed only to `backupStorage` via a scripted, encrypted job.

## Rules

- Every backup type MUST be encrypted: Oracle RMAN `CONFIGURE ENCRYPTION FOR DATABASE ON`; SQL Server `BACKUP ... WITH ENCRYPTION`; PostgreSQL/MySQL dumps encrypted before they leave the host (e.g. `age`/`gpg`, or written to KMS-encrypted object storage); RDS snapshots inherit encryption only if the instance is encrypted (DB-01).
- TDE alone is not enough for logical dumps. — why: `expdp`/`pg_dump` write plaintext unless told otherwise.
- Backup storage buckets/vaults block public access, enforce encryption, and allow only the backup role and named restore operators.
- Backup keys and certificates are backed up separately from the backups they protect. — why: a backup without its key is lost data.
- Copied snapshots (cross-account, cross-region) are re-encrypted with a key the target account controls.
- NEVER keep unencrypted dumps on DBA laptops, jump hosts, shared drives or ticket attachments.
- Archived redo/WAL/binlogs count as backups and follow the same rules.

## Implementation steps

1. Inventory `backupTool` jobs, snapshot policies and any script that runs `expdp`/`pg_dump`/`mysqldump` (`exportJobs`).
2. Enable encryption per tool; create `backupKey` in KMS/vault.
3. Lock `backupStorage`: block public access, bucket/vault policy, default encryption, object lock where available.
4. Set up `offsiteCopy` with re-encryption.
5. Find and delete stray unencrypted dumps; record what was removed.

## Deliverable

```sql
-- Oracle RMAN
CONFIGURE ENCRYPTION FOR DATABASE ON;
CONFIGURE ENCRYPTION ALGORITHM 'AES256';
-- SQL Server
BACKUP DATABASE AppDb TO URL = 'https://<acct>.blob.core.windows.net/backups/AppDb.bak'
  WITH ENCRYPTION (ALGORITHM = AES_256, SERVER CERTIFICATE = BackupCert), COMPRESSION;
```

```bash
# PostgreSQL logical dump: encrypted before it touches disk, to KMS-encrypted bucket
pg_dump -Fc "$DB_URL" | age -r "$BACKUP_PUBKEY" | aws s3 cp - "s3://db-backups/app/$(date +%F).dump.age" --sse aws:kms
```

```hcl
# AWS Backup vault with its own key
resource "aws_backup_vault" "db" { name = "db-vault" kms_key_arn = aws_kms_key.backup.arn }
```

## Verify

- [ ] Each backup job's configuration shows encryption on (RMAN `SHOW ENCRYPTION FOR DATABASE`, SQL Server `msdb.dbo.backupset.key_algorithm` not NULL, AWS Backup vault key set).
- [ ] Every RDS snapshot and cross-region copy shows `Encrypted: true`.
- [ ] Backup bucket/vault policy denies public and non-listed principals.
- [ ] Search of jump hosts and shared drives finds no `.dmp`, `.bak`, `.sql`, `.dump` files with production data.
- [ ] A restore from an encrypted backup succeeds (DB-14).

## Evidence for audit

- Backup job configuration showing encryption, per database.
- Backup storage policy and key policy export.
- Stray-dump cleanup record with date.
