# Control DB-25: DB DR Plan (database keeps serving after a region, site or ransomware loss)

**DPDP:** DPDP Rules 2025 r.6(1)(d) "reasonable measures for continued processing in the event of such confidentiality, integrity or availability of personal data being compromised as a result of a personal data breach, including by way of data-backups".
**Type:** Infra (replication, failover) + Process (DR runbook, drills)
**Bindings:** `drReplication`, `drRegion`, `rpoRto`, `drRunbook`, `drDrillSchedule`, `drKeys`
**Related controls:** DB-02 Encrypted backups, DB-14 Restore testing, DB-15 Backup retention policy, DB-18 Network segregation, DB-26 Credentials in vault

## Requirement

What the law asks: continued processing when personal data is compromised, including through backups (r.6(1)(d)).
What the control means in the app: production databases with personal data replicate to a second location with
the same security (encryption, access, network isolation), there is a written, tested failover procedure that
meets an agreed RPO/RTO, and replication cannot copy a ransomware wipe without a recoverable point.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- RPO / RTO per database — Default: RPO 15 minutes, RTO 4 hours for systems of record; agree with the business.
- DR location — Default: second region in the same country if data location is restricted by contract; otherwise second AZ + cross-region backups.
- Replication method — options: managed cross-region replica (RDS cross-region read replica, Aurora Global Database), Oracle Data Guard, SQL Server Always On AG, PostgreSQL streaming replication. Default: the managed option of the current platform.

## Rules

- Every production DB with personal data has `drReplication` to `drRegion` meeting its `rpoRto`.
- The DR copy has the same controls as primary: encrypted at rest with DR-region keys (`drKeys`), TLS in transit, private network only, same least-privilege accounts. — why: DR copies are often the weakest copy.
- Replication is not a backup: point-in-time recovery and immutable/cross-account backups (DB-02, DB-15) exist alongside it. — why: replicas copy deletes and encryption by ransomware instantly.
- `drRunbook` covers failover, app reconnection (DNS/endpoint, secrets in DB-26), failback, and who decides.
- DR is drilled at least yearly (`drDrillSchedule`) with measured RPO/RTO; DB-14 restore tests do not replace a failover drill.
- Replication lag and replica health are monitored with alerts.
- A personal data breach that triggers failover is also handled as a breach (Act s.8(6)).

## Implementation steps

1. List production DBs with personal data and agree `rpoRto` for each.
2. Enable `drReplication` and DR-region KMS keys; apply the same network and access controls.
3. Store DR endpoints and credentials so the app can switch (DB-26).
4. Write `drRunbook`; run a drill; record measured RPO/RTO and fix gaps.
5. Add lag/health alerts.

## Deliverable

```hcl
# Terraform (shape) — RDS cross-region encrypted replica
resource "aws_db_instance" "dr" {
  provider               = aws.dr
  replicate_source_db    = aws_db_instance.primary.arn
  kms_key_id             = aws_kms_key.dr.arn
  storage_encrypted      = true
  publicly_accessible    = false
  vpc_security_group_ids = [aws_security_group.db_dr.id]
}
```

```markdown
# DR drill record
Date · DB · Scenario · Failover start/end · Measured RPO · Measured RTO · Target met (Y/N) · Issues · Actions/owner · Approved by
```

Oracle: Data Guard standby with `LOG_ARCHIVE_DEST_2` and encrypted tablespaces. SQL Server: Always On AG async replica in DR site.

## Verify

- [ ] Each in-scope DB has a healthy DR replica; lag within RPO.
- [ ] DR copy is encrypted, private and uses the same access controls as primary.
- [ ] A drill in the last 12 months met RPO/RTO or has tracked actions.
- [ ] Backups independent of replication exist and are restorable (DB-14).

## Evidence for audit

- DR architecture and RPO/RTO table.
- Replication configuration export.
- DR drill records with measured results.
