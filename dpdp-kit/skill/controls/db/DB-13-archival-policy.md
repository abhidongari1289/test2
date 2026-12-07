# Control DB-13: Archival Policy (move inactive data to protected storage, then delete on schedule)

**DPDP:** Act s.8(7) erasure when the purpose is no longer served; DPDP Rules 2025 Rule 8 time limits for retention and r.6(1)(a),(b) security of retained data. Archival as a staged step before erasure is an engineering interpretation. Client sheet ref: Rule 8.
**Type:** Process (DB operations)
**Bindings:** `retentionSchedule`, `archiveStore`, `archiveJob`, `archiveAccessPolicy`, `archiveRetrievalProcedure`
**Related controls:** DB-12 Data deletion workflow, DB-15 Backup retention policy, DB-02 Encrypted backups, DB-03 Least privilege access

## Requirement

What the law asks: keep personal data only as long as the purpose (or a law) requires, and keep it secure while held (s.8(7), Rule 8, r.6(1)).
What the control means in the app: data that must be retained but is no longer used day to day (closed policies,
past claims, ex-employees) is moved out of the live database to an encrypted, access-restricted archive with a
fixed deletion date. Archiving is not a way to keep data forever: archived data is erased when its period ends.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Which data classes are archived vs deleted directly — Default: archive only where a law or contract requires retention after the live purpose ends; otherwise delete (DB-12).
- Archive form — archive tables/partitions in a separate schema, a separate archive DB, or encrypted files in object storage. Default: encrypted object storage (Parquet/CSV) with Object Lock set to the retention end.
- Who may retrieve and how fast — Default: on a ticket approved by the data owner, within 5 working days.

## Rules

- Each archived data class has in `retentionSchedule`: archive trigger, archive period, legal basis, deletion date. — why: an archive without an end date is indefinite retention.
- Archived data is removed from the live database in the same job, after a verified copy (row count + checksum).
- `archiveStore` is encrypted with a separate key (DB-01/DB-02), not public, and readable only by `archiveAccessPolicy` roles; application runtime roles have no access.
- Archive retrieval is logged (who, what, why, ticket) and feeds the SIEM (DB-09).
- NEVER restore archived data into the live DB wholesale; retrieve the minimum needed for the request.
- Deletion at the end of the period is automated (lifecycle rule / purge job) and logged in the deletion log (DB-12).
- Erasure requests and consent withdrawal reach archived copies too, unless a legal hold or retention law applies — record which.
- Archive format and schema are documented so data stays readable for the full period.

## Implementation steps

1. Mark archive-eligible classes in `retentionSchedule` with legal basis.
2. Create `archiveStore` (encryption, Object Lock/lifecycle, private access).
3. Write `archiveJob`: select eligible rows → export → verify → delete from live → log.
4. Set `archiveAccessPolicy` and `archiveRetrievalProcedure`.
5. Configure end-of-period deletion and test it with a short-lived test object.

## Deliverable

```markdown
# Archival policy (skeleton)
1. Scope — data classes, databases
2. Schedule — | Data class | Archive after | Delete after | Legal basis | Owner |
3. Storage — location, encryption key, immutability, region (India / approved)
4. Access — roles, approval, logging
5. Retrieval — request, approval, minimum extract, time limit
6. Deletion — automated method, log, erasure requests and legal holds
7. Review — yearly, by DBA + DPO
```

```sql
-- Oracle (shape): move closed claims older than N years to archive table in a separate tablespace, then delete
INSERT /*+ APPEND */ INTO arch.claim SELECT * FROM app.claim WHERE closed_on < ADD_MONTHS(SYSDATE, -12 * :years);
DELETE FROM app.claim WHERE closed_on < ADD_MONTHS(SYSDATE, -12 * :years);   -- only after row-count check passes
```

## Verify

- [ ] Every archived class has a deletion date; no archive object older than its deletion date exists.
- [ ] Archived rows are absent from the live database.
- [ ] An app runtime role is refused access to `archiveStore`.
- [ ] Last retrieval request shows ticket, approver and log entry.

## Evidence for audit

- Approved archival policy with schedule.
- Archive storage config (encryption, lifecycle, access policy).
- Archive job runs and end-of-period deletion log.
