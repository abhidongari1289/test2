# Control 17: Enable Delete Pipeline (erase, anonymise or retain personal data on a schedule and on request, and prove it)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official PDFs for the Auto Logout control and carried into `04-research-notes.md` here as R-10 to R-13 and R-15. **The provisions that matter most for this control (erasure when consent is withdrawn or the purpose is served, the right to erasure, retention periods, notice before erasure, reply times, processors) have NOT been read. The official PDFs returned HTTP 403. They are listed as TO VERIFY (R-01 to R-09). Rules below that depend on them say so. Do not treat any such rule as final until Leela has read the law in a browser.**
**Type:** Feature (with a Process part for retention schedules and proof records)
**Bindings:** `deletionRequestStore`, `retentionScheduleRegistry`, `dataInventory`, `legalHoldRegistry`, `deletionOrchestrator`, `storeAdapters`, `processorNotifier`, `backupPolicy`, `deletionProofStore`, `auditLogger`, `ruleConfigStore`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 18 Allow User Corrections (13, 15, 18 are placeholders; numbers are as given for this task list)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes access control (6(1)(b)) and visibility of access to personal data through logs, monitoring and review (6(1)(c)), and keeping those logs and related personal data for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). **Not verified:** the Act is expected to contain provisions on erasing personal data when consent is withdrawn or the purpose is no longer served, on the Data Principal's right to erasure, on processors erasing, and the Rules are expected to set retention periods, a notice before erasure and reply times (R-01 to R-09). Those texts were not read. This card does not state their content.

What the control means in the app: Every class of personal data has a documented retention period and an end-of-period action. A person's request to erase, or the withdrawal of consent, is recorded, owned, checked against legal holds and legal retention, and then carried out across every store that holds the data, or refused with a stated reason. "Delete" is never only a flag that hides the data. Each deletion leaves a proof record that holds no personal data. An auditor can see the schedule, the requests, the proof records and the test results.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources say nothing or disagree on these points (research notes, section 10). The defaults are proposals, not decisions. **Items marked (LAW) cannot be finalised until the Indian provisions are read.**

- **D1 Soft delete versus erasure** (R-18, R-26, R-43). Options: soft delete is allowed only with a documented end date after which data is erased or anonymised / soft delete is never accepted as erasure of personal data / soft delete is accepted for non-personal records only. Default if the team has no preference: soft delete only with a documented end date, because no source covers it and the end date keeps the data from living forever.
- **D2 Anonymisation as an alternative** (R-26). Options: allowed for classes where re-identification is judged impossible and the test is documented / never allowed / allowed only for statistical copies. Default if the team has no preference: allowed for named classes with a written re-identification test, because no source defines when anonymisation counts as erasure. (LAW)
- **D3 Backups and snapshots** (R-22, R-27, R-58, R-61). Options: let backups expire and block restored deleted data by replaying the erasure list / edit backups / keep backups out of scope. Default if the team has no preference: let backups expire on a documented schedule and replay the erasure list after any restore, because NIST says cryptographic erase is not to be trusted on backed-up media and gives no backup rule.
- **D4 Crypto-shredding** (R-21 to R-24, R-58, R-59). Options: per-person or per-record keys destroyed on erasure / delete the data itself and keep one key / not used. Default if the team has no preference: delete the data itself, and treat per-person keys as a later design change, because one shared key cannot erase one person and OWASP has no key-destruction guidance.
- **D5 Legal holds and required retention** (R-07, R-28). Options: a register of holds and legal retention reasons that every deletion must check / a manual check by a named officer / none. Default if the team has no preference: a register checked automatically, with a named officer who can add holds, because NIST advises consulting retention officers first. (LAW)
- **D6 What an erasure record may keep** (R-11, R-12, R-30, R-32, R-34). Options: request id, class, stores, method, times and result only, with no personal data / also a one-way hash of the identifier / full identity. Default if the team has no preference: the first, because the proof must not become new personal data.
- **D7 Audit logs versus erasure requests** (R-11, R-12, R-15). Options: logs are kept for the legal period and are not erased on request, with personal data masked where possible / logs are erased on request / decide with Control 15. Default if the team has no preference: kept for the legal period, with masking, and align with Control 15, because the verified rules require a year of logs. (LAW)
- **D8 Processors** (R-01, R-33). Options: a written erasure instruction to each processor with their confirmation recorded / contract clause only / out of scope. Default if the team has no preference: instruction plus recorded confirmation, because responsibility is shared. (LAW)
- **D9 Retention periods and reply times** (R-02, R-08, R-09). Options: take the periods and times from the law and sector rules once read / set interim values by the team. Default if the team has no preference: take them from the law once read, and mark every number "interim" until then. (LAW)
- **D10 Notice before erasure** (R-08). Options: send a notice before scheduled erasure for the classes the law names / no notice. Default if the team has no preference: wait for the law to be read, then follow it. (LAW)
- **D11 Object storage** (R-20, R-25). Options: an object delete in the storage service counts as erasure / also remove versions and replicas / use per-object keys. Default if the team has no preference: object delete plus removal of all versions, and record the provider's own statement on replicas, because the owner cannot destroy media.
- **D12 Archive copies** (R-20, R-25). Options: an archive counts as retained, with its own end date / an archive counts as deleted / no archive step. Default if the team has no preference: an archive counts as retained and gets its own end date.
- **D13 Identity checks for requests** (R-52, R-53). Options: verify the person through the signed-in session / extra verification for erasure / staff may raise on behalf with a record. Default if the team has no preference: a signed-in session plus a confirmation step, because the sources say nothing on identity.
- **D14 Approval for bulk and sensitive deletes** (R-56). Options: two-person approval / one approver / none. Default if the team has no preference: two-person approval above a documented size, because ASVS asks it at L3 for high-value flows.
- **D15 Target ASVS level** (R-40 to R-43). Options: L1 / L2 / L3. Default if the team has no preference: L2 for classification and documentation, and L3 for automatic deletion (14.2.7) as the target for this control, because that is the only automatic-deletion row.
- **D16 Verification depth** (R-31). Options: tool result only / tool result plus a search for the person across every store / plus sampling. Default if the team has no preference: tool result plus a search across every store, because NIST says elaborate sampling is not necessary unless policy requires it.
- **D17 Scheduled purge job design** (R-55, R-56). Options: dry run, size limit, alert on abnormal counts and resumable runs / simple scheduled delete. Default if the team has no preference: the first.
- **D18 Boundary with other controls.** Options: this control owns erasure and retention of personal data, Control 15 owns log retention, Control 13 owns what is logged, Control 18 owns corrections / merge some. Default if the team has no preference: the first, because every number should have one owner.
- **D19 Manual scripts and support tools** (R-56). Options: allowed only with approval, a dry run and a result record / removed / allowed freely. Default if the team has no preference: the first.
- **D20 Cascades and references** (R-55). Options: a documented deletion order per entity with a transaction / database cascades only / none. Default if the team has no preference: a documented order, because database cascades delete without a record or a check.
- **D21 Exceptions.** Options: no exceptions / written, time-limited exception approved by the security owner and kept in a register. Default if the team has no preference: the written, time-limited exception.

## Rules

Rules marked (LAW) depend on provisions that were not read and are provisional.

**Policy and inventory**
- Every class of personal data MUST have a documented retention period and an end-of-period action (erase or anonymise). (R-02, R-08, R-41, R-43; see D1, D9; LAW)
- The data inventory MUST list every store that holds each class, including search indexes, caches, files, archives, backups and copies held by processors. (R-40, R-46, R-48; see D3, D8)
- Retention periods MUST be held in configuration, documented and changeable without a code release. (R-41)
- A soft delete MUST have a documented end date after which the data is erased or anonymised. (R-43; see D1)

**Requests and triggers**
- A deletion request from a person MUST be recorded, assigned an owner, answered within the legal time and its outcome recorded. (R-04, R-06, R-09; LAW; see D9)
- Closing a request ticket MUST NEVER be the only action; the data action and its proof MUST be linked to the request. (R-30, R-32)
- Withdrawal of consent MUST stop the processing that relied on it and MUST start an erasure review. (R-01, R-03; LAW)
- A request MUST be tied to a verified identity. (R-52, R-53; see D13)
- Only authorised roles MUST be able to run a delete, and the check MUST be on the server and on the specific object. (R-52, R-53, R-62, R-63)
- Bulk or sensitive deletes MUST require approval. (R-56; see D14)

**Decision before deleting**
- Every deletion MUST check the legal hold and legal retention register first and MUST record the result. (R-07, R-28; see D5)
- Every deletion MUST state whether the data is erased, anonymised or retained for a named reason. (R-07, R-28)
- A refusal or partial erasure MUST state the reason and MUST be recorded. (R-07, R-28; LAW)

**Carrying it out**
- A deletion MUST cover every store in the inventory. (R-40, R-46; see D11, D12)
- A delete MUST be previewed, run in one transaction where one store is involved, and file removal MUST follow the commit. (R-55; see D20)
- A failed removal in storage MUST be retried or queued and MUST raise an alert, not only be logged. (R-31)
- Cascades MUST follow a documented order and MUST NEVER delete rows that a legal hold covers. (R-55, R-07; see D20)
- Processors MUST be told to erase and their confirmation MUST be recorded. (R-01, R-33; LAW; see D8)
- Backups MUST have a documented position, and a restore MUST NEVER bring back data that was erased. (R-22, R-27, R-61; see D3)
- Keys MUST NEVER be destroyed as the only erasure method unless the preconditions for cryptographic erase are met and documented, including every copy of every key. (R-22, R-23; see D4)
- Sensitive data MUST NEVER be left in caches or search indexes after erasure. (R-44)

**Proof and audit**
- Every deletion MUST leave a proof record: what, class, stores, method, who or what triggered it, when, and the verification result. (R-30, R-32, R-34)
- A proof record MUST NEVER hold personal data. (R-11, R-32; see D6)
- A deletion MUST be verified, and the verification result MUST be recorded. (R-31; see D16)
- Every deletion MUST be written to the audit log, and the log MUST be protected from edit and delete. (R-50, R-51, R-39, R-64)
- Audit logs and erasure records MUST be kept for at least one year and MUST NEVER be erased on request while the law requires them. (R-11, R-12, R-15; see D7)

**Scheduled and manual jobs**
- Purge jobs MUST run on a schedule with a dry run, a size limit, an alert on abnormal counts, and MUST be resumable. (R-55, R-56; see D17)
- Manual delete scripts MUST have review, approval and a result record. (R-56; see D19)
- Job schedules and values MUST be changeable only by authorised administrators, and each change MUST be audited. (R-60, R-61)

**Storage and keys**
- Files in object storage MUST be removed with all their versions and the provider's replica position MUST be recorded. (R-20, R-25; see D11)
- Keys MUST have a documented lifecycle that includes decommission, and an inventory. (R-45, R-46, R-57)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frameworks, every place data is deleted or hidden (soft delete flags, status values, archive steps, hard deletes, cascades), every store that holds personal data (databases, indexes, caches, files, archives, backups, copies at processors), how a person asks for erasure today and what happens to the request, how consent withdrawal is handled, what retention jobs exist and what they cover, how deletes are logged, and how keys are managed. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **data inventory** in `dataInventory`: every class of personal data and every store and copy that holds it.
3. Write the **retention schedule** in `retentionScheduleRegistry`: period, end-of-period action and legal basis per class, using D1, D2 and D9. Mark every unconfirmed number "interim".
4. Build `legalHoldRegistry` and the check that every deletion runs first (D5).
5. Build `deletionRequestStore`: intake, identity check (D13), owner, due date, status and linked proof.
6. Build `deletionOrchestrator` with an adapter per store in `storeAdapters`: preview, documented order, one transaction where possible, file removal after commit, retry queue, alert on failure, and verification (D16, D20).
7. Add `processorNotifier` (D8) and `backupPolicy` (D3, D4), including blocking restored deleted data.
8. Replace flag-only deletes and manual scripts with the pipeline, or give them an end date and approval (D1, D19).
9. Build scheduled purge jobs with dry run, limits, alerts and resumable runs (D17), with approval where D14 requires it.
10. Write proof records to `deletionProofStore` and audit entries to `auditLogger`, with no personal data (D6, D7).
11. Put rule and schedule management behind administrator-only access in `ruleConfigStore` and audit every change.
12. Turn each line under "Verify" into an automated or manual test.
13. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D21 and a list of rules marked "pending decision" or "(LAW) pending verification". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// One pipeline: check holds, preview, delete in order, verify, prove. Never just set a flag.
async function erase(req: ErasureRequest, dryRun: boolean) {
  const plan = await inventory.storesFor(req.subjectId);          // every store, copy and processor
  const hold = await legalHolds.check(req.subjectId, plan.classes);
  if (hold.blocked) {
    return proof.record({ requestId: req.id, outcome: "retained", reason: hold.reasonCode });   // no personal data
  }
  if (dryRun) return { preview: plan.summary() };                  // counts only

  await db.transaction(async (tx) => {
    for (const step of plan.orderedSteps) await step.delete(tx, req.subjectId);   // documented order
  });
  for (const file of plan.files) await retryQueue.run(() => storage.removeAllVersions(file));  // after commit
  await processors.notify(req.id, plan.processors);                // confirmation recorded later

  const leftovers = await verifier.searchAllStores(req.subjectId); // search, not only tool status
  await proof.record({
    requestId: req.id, classes: plan.classes, stores: plan.storeIds, method: "erase",
    triggeredBy: req.trigger, at: clock.now(), verified: leftovers.length === 0,
  });                                                              // no personal data in the record
  if (leftovers.length) alert("erasure-incomplete");
  await audit.log({ event: "erasure", requestId: req.id });        // protected, no personal data
}

// Retention job: dry run first, size limit, resumable.
async function purge(classId: string, dryRun: boolean) {
  const due = await retention.dueRecords(classId, { limit: MAX_BATCH });
  if (due.length > ABNORMAL_COUNT) alert("purge-abnormal-count");
  if (dryRun) return due.length;
  for (const batch of chunk(due, 500)) await erase.batch(batch);   // idempotent; can resume
}
```

## Bad pattern

```typescript
// BAD: a flag that only hides the record. The personal data stays forever.
await repo.update(id, { deleted: true });                          // BAD: no end date, no erasure

// BAD: closing the request ticket is treated as the deletion.
await tickets.update(ticketId, { status: "CLOSED" });              // BAD: nothing was deleted

// BAD: withdrawing consent only records a row.
await consent.insert({ userId, status: "WITHDRAWN" });             // BAD: no stop, no erasure review

// BAD: delete the file before the database commit, or ignore a failure.
await storage.remove(path); await db.commit();                     // BAD: a rollback leaves a broken record
try { await storage.remove(path); } catch (e) { log.error(e); }    // BAD: orphan file, no retry, no alert

// BAD: cascades delete without a hold check or a record.
// ON DELETE CASCADE on every foreign key                          // BAD: silent loss, no proof

// BAD: the proof record holds the person's details.
await proof.record({ name, email, deletedAt });                    // BAD: new personal data

// BAD: restore a backup and bring erased people back.
await restore(backupId);                                           // BAD: erasure list not replayed

// BAD: a manual script with no approval, no dry run, no record.
await db.query("DELETE FROM records WHERE created < $1", [cutoff]); // BAD: no review, no result record

// BAD: a retention job that only cleans one technical table and is run by hand.
// npm run purge                                                    // BAD: personal data classes never covered
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never run against production.

- [ ] Every class of personal data has a retention period and an end-of-period action in the schedule. (positive)
- [ ] The data inventory lists every store, copy, archive and processor for each class. (edge)
- [ ] A test erasure request is recorded with an owner and a due date, and the owner sees it. (positive)
- [ ] Closing the request without the data action is refused or flagged. (negative)
- [ ] Withdrawing consent for a test person stops the dependent processing and creates an erasure review. (positive)
- [ ] An erasure request from another person's session for a different subject is refused. (negative)
- [ ] A user without the delete role is refused on the server for single and bulk deletes. (negative)
- [ ] A subject under a legal hold is not erased, and the record states the reason. (negative)
- [ ] A dry run shows counts and deletes nothing. (positive)
- [ ] After erasure, a search across every store finds nothing for the test person. (positive)
- [ ] Files in object storage are removed with all versions. (positive)
- [ ] A forced storage failure queues a retry and raises an alert. (negative)
- [ ] A forced database failure leaves both the data and the files untouched. (negative, edge)
- [ ] Cascaded rows are removed in the documented order and held rows are untouched. (edge)
- [ ] Soft-deleted test records are erased or anonymised on the documented end date. (positive, edge)
- [ ] A scheduled purge with a record count above the limit raises an alert and stops. (negative)
- [ ] An interrupted purge resumes without deleting twice or skipping. (edge)
- [ ] The proof record exists for each deletion and holds no personal data. (positive)
- [ ] The audit log has an entry for each deletion and refuses edit or delete by ordinary roles. (positive, negative)
- [ ] Audit logs and proof records survive an erasure request for the same person during the legal period. (edge)
- [ ] The processor receives the instruction and its confirmation is stored. (positive)
- [ ] After a test restore, erased test people are not present. (negative)
- [ ] Caches and search indexes no longer return the test person. (negative)
- [ ] A manual delete script without approval is refused or flagged. (negative)
- [ ] A change to a retention period needs an administrator and is audited. (negative, positive)
- [ ] Reply and due dates match the legal time once confirmed. (positive; LAW)

## Evidence for audit

- The data inventory and the retention schedule, with the legal basis and owner per class.
- The recorded answers to D1 to D21 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- The legal hold register and the process for adding and releasing holds.
- Sample proof records (no personal data) and the matching audit entries.
- The request register with due dates and outcomes.
- Purge job configuration, dry-run output, alert rule and a recorded test alert.
- Test run output for every "Verify" item.
- The backup position (schedule, expiry, restore procedure with the erasure replay).
- Processor instructions and confirmations.
- The key lifecycle document and key inventory, and the written position on cryptographic erase if used.
- The exceptions register, if any (D21).
- The record that the Indian erasure, retention and notice provisions were read and mapped, with date and reader.