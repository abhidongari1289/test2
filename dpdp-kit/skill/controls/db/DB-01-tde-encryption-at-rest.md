# Control DB-01: DB Encryption at Rest (TDE: data files unreadable without the key)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "appropriate data security measures, such as securing of personal data through encryption"; Act s.8(5) reasonable security safeguards
**Type:** Infra (database storage, keys)
**Bindings:** `dbEngines`, `tdeMechanism`, `keyStore`, `keyRotation`, `encryptedReplicas`
**Related controls:** DB-02 Encrypted backups, DB-20 TLS for DB connections, DB-26 Credentials in vault, 26 Secrets

## Requirement

What the law asks: secure personal data through encryption (r.6(1)(a)).
What the control means in the app: every database that holds personal data, including replicas, standbys,
snapshots and temp/undo/redo/WAL files, is encrypted at rest with a key held in a KMS or HSM-backed wallet. A
stolen disk, snapshot or data file copy is unreadable without that key.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Mechanism per engine — Oracle TDE (tablespace), SQL Server TDE, PostgreSQL/MySQL on managed cloud storage encryption (RDS/Aurora `storage_encrypted`), or volume encryption (LUKS/EBS) for self-hosted. Default: the engine's native TDE where licensed; managed storage encryption on cloud.
- Key ownership — provider-managed vs customer-managed key (CMK). Default: customer-managed KMS key, because it allows revocation, rotation records and access audit.
- Column-level encryption on top of TDE for the highest-risk fields (government IDs, health, bank) — Default: yes for those fields; TDE does not protect against a user who can query the table.

## Rules

- Every production and pre-prod database holding personal data MUST be encrypted at rest; this includes read replicas, standbys, snapshots and exports. — why: an unencrypted replica defeats the control.
- Oracle: encrypt tablespaces (`ENCRYPTION USING 'AES256' ENCRYPT`), not just individual columns; wallet is auto-login only where an HSM or KMS protects it.
- SQL Server: TDE enabled per database; the certificate protecting the DEK is backed up with its private key to a secured location separate from the database backups.
- RDS/Aurora: `storage_encrypted = true` at creation (cannot be turned on later; requires snapshot → encrypted copy → restore).
- Keys live in `keyStore` (KMS, HSM, Oracle wallet in a restricted path), NEVER on the same disk unprotected or in the repo.
- Key access is limited to the database service role and named key administrators; key administrators are not the same people as DBAs where team size allows (separation of duties).
- Keys are rotated per `keyRotation` (Default: yearly master key rotation; immediately on suspected exposure).
- Key loss plan exists: losing the key means losing the data, so key backup/escrow is documented and tested with DB-14.

## Implementation steps

1. List `dbEngines` and every instance, replica and snapshot holding personal data (use DB-21 data flow map).
2. Check current encryption status per instance (queries under Verify).
3. Create the key in `keyStore`; grant only the DB service role.
4. Enable `tdeMechanism` per engine; for unencrypted RDS, copy snapshot with encryption and cut over in a maintenance window.
5. Record key id, rotation date and owner per instance.

## Deliverable

```sql
-- Oracle (19c+): keystore open, then encrypt tablespace online
ADMINISTER KEY MANAGEMENT SET KEY USING TAG 'dpdp-2026' FORCE KEYSTORE IDENTIFIED BY EXTERNAL STORE WITH BACKUP;
ALTER TABLESPACE users ENCRYPTION ONLINE USING 'AES256' ENCRYPT;

-- SQL Server
CREATE DATABASE ENCRYPTION KEY WITH ALGORITHM = AES_256 ENCRYPTION BY SERVER CERTIFICATE TDE_Cert;
ALTER DATABASE AppDb SET ENCRYPTION ON;
```

```hcl
# AWS RDS / Aurora PostgreSQL: encrypted storage with a customer-managed key
resource "aws_db_instance" "app" {
  storage_encrypted = true
  kms_key_id        = aws_kms_key.db.arn
}
resource "aws_kms_key" "db" { enable_key_rotation = true }
```

## Verify

- [ ] Oracle: `SELECT tablespace_name, encrypted FROM dba_tablespaces;` shows `YES` for every tablespace with application data.
- [ ] SQL Server: `SELECT db_name(database_id), encryption_state FROM sys.dm_database_encryption_keys;` shows `3` (encrypted) for each app DB and `tempdb`.
- [ ] AWS: `aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,StorageEncrypted,KmsKeyId]'` shows `true` for every instance and replica.
- [ ] Key policy grants decrypt only to the DB service role and named administrators.
- [ ] Self-hosted: data volumes show as LUKS/encrypted (`lsblk -f`).

## Evidence for audit

- Encryption status output per instance, dated.
- KMS key policy and rotation setting export.
- Key register: instance, key id, owner, last rotated, backup/escrow location.
