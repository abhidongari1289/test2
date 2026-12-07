# Control DB-12: Data Deletion Workflow (delete personal data when its purpose or retention period ends)

**DPDP:** Act s.8(7) erase personal data when consent is withdrawn or the specified purpose is no longer served; Act s.12(3) right to erasure; DPDP Rules 2025 Rule 8 erasure timelines and 48-hour prior notice for specified classes, with logs/traffic data kept at least one year. Client sheet ref: Rule 8.
**Type:** Process (scheduled DB jobs and request handling)
**Bindings:** `retentionSchedule`, `deletionJob`, `erasureRequestSource`, `deletionLog`, `legalHoldList`, `userNotifier`
**Related controls:** DB-13 Archival policy, DB-15 Backup retention policy, DB-11 Data minimization, DB-21 DB data flow map, DB-08 Log retention 1 year

## Requirement

What the law asks: erase personal data once the purpose is served or consent is withdrawn, and for specified
classes after the Rule 8 period, giving the person 48 hours' notice first (s.8(7), Rule 8).
What the control means in the app: every table holding personal data has a retention period and a trigger
(account closed, policy ended, consent withdrawn, erasure request). A scheduled job deletes or irreversibly
anonymises expired rows across all tables and copies, logs what it did, and respects legal holds.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Retention period per data class — must come from legal/business (insurance, tax and employment laws may require keeping some data). Default: none — ask; do not invent periods.
- Hard delete vs anonymise — Default: hard delete PII columns/rows; anonymise only where aggregate records must stay (finance, claims totals), with all identifiers removed.
- Run frequency — Default: daily job, batch-limited to avoid locking.

## Rules

- Every PII table in DB-21 has an entry in `retentionSchedule`: trigger, period, legal basis, method (delete / anonymise). — why: deletion without a schedule is ad hoc and unprovable.
- Deletion covers child tables, history/audit-copy tables, staging, caches, search indexes, file storage and replicas linked to the subject.
- Soft delete (`deleted_at`) alone is NOT erasure; soft-deleted rows are purged within the stated period.
- Rows on `legalHoldList` (dispute, investigation, statutory requirement) are skipped and the reason recorded.
- For Rule 8 specified classes, `userNotifier` sends the 48-hour notice before erasure and the job honours a user response.
- Access/security logs are kept ≥ 1 year (DB-08) even after the subject's data is deleted; logs hold IDs, not copies of PII.
- Every run writes `deletionLog`: run id, table, rows deleted/anonymised, trigger, start/end, errors — never the deleted values.
- Deletion runs with a dedicated least-privilege account (DB-03), not a DBA's personal account.
- Backups are not edited; deleted data ages out under DB-15, and restores re-apply deletions (DB-14).

## Implementation steps

1. Build `retentionSchedule` from DB-21 with legal/business sign-off.
2. Write `deletionJob` per data class (SQL procedure or app job) in dependency order; batch and make it idempotent.
3. Wire `erasureRequestSource` (user requests, consent withdrawal) to queue subjects for the job.
4. Add `legalHoldList` check and `userNotifier` for Rule 8 classes.
5. Write `deletionLog`; alert on failure; run in non-prod with masked data before enabling in prod.

## Deliverable

```sql
-- PostgreSQL procedure (shape): expired employees, children first, batched, logged
CREATE PROCEDURE purge_expired_employees(batch int DEFAULT 1000) LANGUAGE plpgsql AS $$
DECLARE ids bigint[]; BEGIN
  SELECT array_agg(id) INTO ids FROM (SELECT id FROM employee e
    WHERE e.exit_date < now() - interval '<period from schedule>'
      AND NOT EXISTS (SELECT 1 FROM legal_hold h WHERE h.subject_id = e.id) LIMIT batch) s;
  DELETE FROM dependent WHERE employee_id = ANY(ids);
  DELETE FROM employee  WHERE id = ANY(ids);
  INSERT INTO deletion_log(run_at, table_name, rows, trigger) VALUES (now(), 'employee', coalesce(cardinality(ids),0), 'retention');
END $$;
```

```markdown
# Retention schedule
| Data class | Tables | Trigger | Period | Legal basis | Method | Owner |
```

## Verify

- [ ] Every PII table appears in the retention schedule.
- [ ] Seed an expired test subject in non-prod; after the job, no row in any linked table or file store references it.
- [ ] A subject on legal hold is skipped and logged.
- [ ] Deletion log for the last 30 days shows daily runs with no unhandled failures.

## Evidence for audit

- Signed retention schedule.
- Deletion job code and schedule config.
- Deletion log extract and one completed erasure request trail (request → notice → deletion → confirmation).
