# Control 13: Enable CRUD Logs (a trustworthy record of who created, read, changed or deleted personal data)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-65 to R-68. Re-check them against the official text before sign-off. The sections on accuracy (8(3) of the Act), breach intimation, access to information, correction and erasure (R-72 to R-76) have not been opened and are **TO VERIFY**; they are not cited as authority here.
**Type:** Feature
**Bindings:** `auditRecorder`, `auditStore`, `actorResolver`, `auditContext`, `piiMinimiser`, `auditPolicyRegistry`, `auditReader`, `eventLogger`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 14 Track Failed Attempts, 15 Retain Logs for 12 Months, 16 Forward Logs to SIEM, 17 Enable Delete Pipeline, 18 Allow User Corrections

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect and investigate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not use the words "create, read, update, delete". This control is one technical safeguard that supports the duty, and the mapping to Rule 6(1) clauses is an interpretation to confirm with legal advice.

What the control means in the app: For every kind of personal data in scope, a written audit policy says which actions are recorded (create, update, delete, and the reads the team decides to record). Every path that changes data, including bulk, raw, scheduled and imported changes, leaves a record naming who acted, what was touched, when, from where, in which request, and what the outcome was. The actor comes from the server's own login state, never from something the client sends. Records hold the minimum personal data needed, cannot be edited or deleted by the people and code they describe, are copied to a separate place, and can be read only by named roles whose reading is itself recorded. If a record cannot be written, the system does what the team decided in advance and raises an alert. An auditor can see the policy, sample records, the tests and the access rules.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 13). The defaults are proposals, not decisions.

- **D1 Which actions on which data are recorded** (R-08, R-09, R-15, R-16, R-27, R-28, R-48, R-66). Options: creates, updates and deletes of all personal data / those plus reads of the most sensitive classes only / those plus every read of personal data. Default if the team has no preference: creates, updates and deletes of all personal data plus reads of the most sensitive classes and every export, because no source requires every read and logging everything adds volume and cost (CWE-779), while Rule 6(1)(c) asks for visibility of access.
- **D2 Granularity of read records** (R-08, R-28, R-48). Options: one record per record viewed / one record per query with the count and the filter / one record per export or reveal only. Default if the team has no preference: one record per reveal of a single record and one per list, search or export with the filter and the number of rows returned, because it answers "who saw this person's data" without a row per screen refresh.
- **D3 What goes into the record about values** (R-06, R-38, R-42, R-51). Options: field names only / old and new values in clear / old and new values masked or hashed for sensitive fields and clear for the rest / a protected reference to a copy held under stricter access. Default if the team has no preference: field names always, values masked or hashed for sensitive fields, and clear values only for non-personal fields, because the sources say to keep sensitive data out of logs and no source says how to keep both.
- **D4 When the record cannot be written** (R-14, R-32, R-35, R-55). Options: refuse the action (fail closed) on every route / let the action go ahead and alert (fail open) / refuse for sensitive classes and for deletes, allow elsewhere with an alert. Default if the team has no preference: the third option, because OWASP says to fail closed and NIST calls a full log a decision, and sensitive actions without a record are the worst case. A failed write must never be silent in any option.
- **D5 Where the records live and whether an attempt that fails leaves a record** (R-13, R-30, R-09). Options: in the same store and same transaction as the data / in the same store but a separate transaction / in a separate store written after commit / a combination of a local write plus a copy to a separate store (control 16). Default if the team has no preference: write in the same transaction as the data for committed changes, and also record refused or rolled-back attempts through a separate write, with a copy to a separate store, because a rolled-back change can otherwise vanish with its own record.
- **D6 How the trail resists tampering** (R-12, R-31, R-32, R-54, R-61). Options: restrict database permissions so the application can insert but not update or delete / append-only tables or storage / hash chaining or signed digests per batch / all of these. Default if the team has no preference: insert-only permission for the application plus a separate copy, with digests per batch added if the lead wants stronger proof, because sources list the options and require none.
- **D7 Whether a client may post its own activity events** (R-22, R-59, R-11). Options: never / only from an allow-list of event names and fields, marked as client-reported and kept apart from the audit trail / any event. Default if the team has no preference: allow-listed events kept apart and marked client-reported, with no client event counted as proof of a data change, because the actor and the facts of a change must come from the server.
- **D8 Who is the actor for system and administrator actions** (R-22, R-23, R-58, R-59). Options: record the system job as the actor with the job name / record the system job plus the person or event that triggered it / record an administrator acting on behalf as the administrator with the target user in a second field. Default if the team has no preference: the third for administrators and the second for jobs, because decisions should trace to an originating party and the sources are silent on jobs.
- **D9 Soft delete, restore and archive** (R-48). Options: log soft delete and restore like any change / log only hard delete / log soft delete as a delete with a flag. Default if the team has no preference: log soft delete as a delete action with a soft flag and log restore as a create-type action, because no source names soft delete, and an audit trail that misses it can hide a removal.
- **D10 One shared trail or several tables** (R-01, R-05, R-36). Options: one shared record shape and store for all domains / domain-specific tables allowed if each follows the common fields and is listed in an inventory / free choice. Default if the team has no preference: domain tables allowed under a common minimum field set and an inventory, because ASVS asks for an inventory and NIST for central correlation.
- **D11 Who may read the trail** (R-26, R-33, R-44, R-61). Options: security and audit roles only / those plus data owners for their own area / those plus a person for the records about themselves. Default if the team has no preference: security and audit roles only, with every read of the trail recorded, and nobody reviewing records about their own actions, because NIST asks to state who may read logs and to consider separation of duties. Records about a person served to that person is a decision for the controls on access and corrections (controls 11, 18).
- **D12 Target ASVS level** (R-08, R-18, R-23). Options: L1 / L2 / L3. Default if the team has no preference: L2 for all rules and L3 for reads of sensitive data, because most V16 rows are L2 and the read rows are L3. The level of ASVS 16.3.2 is TO VERIFY.
- **D13 Time** (R-03, R-29, R-56, R-69). Options: stored as UTC / stored with an explicit offset. Default if the team has no preference: UTC, with the clock source named and checked, because one time zone makes timelines simple and CERT-In asks for synchronised clocks.
- **D14 Event vocabulary and the action field** (R-47 to R-49). Options: a closed list that includes the OWASP names (sensitive create, read, update, delete) / an open list with a naming rule / the current list plus new values as needed. Default if the team has no preference: a closed list with a recorded review for each new value, because a closed list is testable.
- **D15 Audit of the audit configuration** (R-50). Options: record every change to which data is audited, to who may read the trail, and to retention / treat as ordinary code review only. Default if the team has no preference: record every change, because the vocabulary has an event for monitoring being disabled.
- **D16 Boundary with other controls** (section 13 item 18 of the notes). Options: this control owns the content and completeness of data-change records, control 14 owns authentication attempts and failures, control 15 owns the retention period, control 16 owns transport and the separate store, control 17 owns what happens to records when data is erased, control 18 owns correction flows / each control keeps its own copies of these rules. Default if the team has no preference: the first, because every rule should have one owner.
- **D17 Records that hold personal data when a person asks for erasure** (R-67, R-75, R-76). Options: keep the records for the retention period and minimise the personal data in them / erase or pseudonymise on request / follow the answer from control 17. Default if the team has no preference: follow control 17, because the duties conflict in ways the research could not settle and the Indian legal text for erasure is TO VERIFY.
- **D18 Retention of data-change records** (R-34, R-67, R-70). Options: follow the decision for control 15 / 365 days / 180 days. Default if the team has no preference: the decision for control 15, so every log type shares one period. Confirm whether data-change records count as "logs of processing".
- **D19 Alert design for lost or missing records** (R-35, R-37, R-45). Options: an alert on every write failure / an alert when failures pass a threshold / an alert when a source stops producing records for a set time. Default if the team has no preference: all three for sensitive classes, because no source gives numbers and silence is the failure to catch.
- **D20 Tests for coverage** (section 12 topic 15 of the notes). Options: write them from the Verify list below / wait for the OWASP testing guide pages to be read / both. Default if the team has no preference: write them from the Verify list and read the testing guide later, because no source read gives a test procedure.
- **D21 Exceptions.** Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because no source covers this and an auditor will ask.
- **D22 Sources not yet read** (section 13 item 20 of the notes). Options: cite only what was read and mark the rest TO VERIFY / wait for NIST SP 800-53 audit controls, the CIS safeguard text and the Indian legal text. Default if the team has no preference: cite only what was read and mark the rest TO VERIFY.

## Rules

**Policy and inventory**
- Every kind of personal data in scope MUST have a documented audit policy that names the actions recorded. (R-01, R-15, R-16, R-25, R-27; see D1)
- An inventory MUST list every place audit records are produced, their format, store, access rules and retention. (R-01, R-04; see D10)
- Audit recording MUST be implemented as the policy documents. (R-17)
- Audit scope MUST be reviewed whenever a new kind of personal data or a new write path is added. (R-09, R-52; see assumption A-04)

**What is recorded**
- Creates, updates and deletes of personal data MUST each produce an audit record. (R-09, R-17, R-48, R-53; see D1)
- Reads of the data classes chosen under D1 MUST produce an audit record at the granularity set in D2. (R-08, R-17, R-18, R-48, R-66; see D1, D2)
- Every export or bulk read of personal data MUST produce an audit record that names the filter and the number of rows. (R-08, R-48; see D2)
- Every write path (ordinary, bulk, raw query, scheduled job, import, migration script run by hand) MUST produce audit records. (R-09, R-52)
- Soft delete and restore MUST produce audit records. (R-48; see D9)
- A refused, failed or rolled-back attempt to change sensitive data MUST leave a record. (R-09, R-10; see D5)
- A change to the audit policy, to who may read the trail, or to retention MUST produce an audit record. (R-50; see D15)

**Content of a record**
- Every record MUST carry the time, the actor, the action, the kind and identifier of the record touched, the source address, the request or correlation identifier, and the outcome. (R-02, R-27, R-53)
- The names of the fields changed MUST be recorded for every update. (R-02, R-27)
- Values of sensitive fields MUST NEVER be written in clear text to the trail. (R-06, R-38, R-42, R-51; see D3)
- A delete record MUST still identify what was deleted, by kind and identifier, even when values are withheld. (R-02, R-27)
- Free text and client-supplied values written into a record MUST be encoded or sanitised and MUST have a size limit. (R-11, R-43; see assumption A-05)
- The action value MUST come from the closed list in D14. (R-47, R-48; see D14)

**Actor and context**
- The actor MUST be taken from the server's authenticated session or service credential, and MUST NEVER be taken from a field the client controls. (R-22, R-58, R-59)
- A client MUST NEVER be able to write an audit record about data it changed. (R-22, R-58; see D7)
- Events reported by a client MUST be stored apart from the audit trail, restricted to an allow-list of event names and fields, and marked as client-reported. (R-11, R-22; see D7)
- The source address MUST come only from a field set by a trusted proxy. (R-22, R-58; see control 12)
- System jobs and administrators acting for others MUST be recorded as decided in D8. (R-23; see D8)
- Audit context (actor, request identifier, source) MUST reach every write, including those made after an asynchronous step; a write with no actor MUST be recorded as such and counted. (R-02, R-09; see assumption A-06)

**Protection of the trail**
- The application account that writes audit records MUST NEVER have permission to update or delete them. (R-12, R-31, R-61; see D6)
- Audit records MUST be copied to a separate system. (R-13, R-30; see control 16)
- Tamper protection MUST follow the decision in D6, and its status MUST be monitored. (R-32, R-37, R-54; see D6)
- Only the roles named in D11 MUST be able to read the trail, and every read of the trail MUST itself be recorded. (R-26, R-33, R-44; see D11)
- Nobody MUST review records about their own actions as the only reviewer. (R-26; see D11)
- Audit records MUST NEVER be written to a destination that is not in the inventory. (R-04)
- Audit stores and their backups MUST be protected like the data they describe. (R-39, R-62)

**Failure and alerting**
- When an audit record cannot be written, the system MUST follow the decision in D4 and MUST raise an alert. (R-14, R-32, R-35, R-55; see D4)
- A failed audit write MUST NEVER be silent, and it MUST NEVER let a transaction complete as if the record existed on a class that D4 says must fail closed. (R-14, R-55)
- The system MUST alert when audit volume from a source drops to zero or falls sharply, and when storage reaches a set fullness. (R-35, R-37, R-45; see D19)
- Audit writing MUST NEVER be switched off by a configuration value without an audit record and an alert. (R-50; see D15)

**Time**
- Audit times MUST be in the format set by D13 and come from a synchronised clock. (R-03, R-29, R-56, R-69; see D13)
- Every audit record MUST use the same clock source for its time, even across services. (R-29)

**Retention and erasure**
- Audit records MUST be kept for at least the retention period set by control 15. (R-34, R-67, R-70; see D18)
- Audit records MUST NEVER be deleted before the retention period ends except under the decision in D17. (R-34, R-67; see D17)
- Personal data in audit records MUST be limited to what the policy lists. (R-28, R-38; see D3, D17)

**Testing and administration**
- Audit coverage MUST be tested for every write path, including bypass cases. (see D20)
- Changes to audit settings MUST be restricted to authorised administrators and MUST be audited. (R-50; see D15)
- An exception to any rule MUST be written, time-limited and approved. (see D21)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks, how data is written (ordinary saves, bulk and raw queries, scheduled jobs, imports, scripts), every existing audit or activity table or log and its fields, how the actor and source address are found, how request context reaches writes, which data classes hold personal data and which are covered, what is recorded for reads and exports, what happens when a record cannot be written, who can read or change audit records and how, whether records are copied elsewhere, how time is stored, how long records are kept, and whether clients can post events. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **data inventory**: every kind of personal data and every place it is written or read, classed by sensitivity and marked in or out of scope with a reason.
3. Write the **audit policy** for each class in `auditPolicyRegistry` (actions recorded, values handling, read granularity, store, retention owner), using D1 to D3, D9 and D14.
4. Build `actorResolver` and `auditContext` following D8, so the actor, source address and request identifier come from the server and reach every write path, including asynchronous ones.
5. Build or adjust `auditRecorder` and `auditStore`: one common minimum field set, creates, updates, deletes (soft and hard), bulk and raw paths, refused attempts, and the write mode from D4 and D5.
6. Build `piiMinimiser` following D3: field-name recording, masking or hashing of sensitive values, encoding and size limits on free text, with a test that known sensitive fields never appear in clear.
7. Add read and export records following D1 and D2, including filter and row count.
8. Apply tamper protection from D6: separate write permission, insert-only access, copy to the separate store, and monitoring of its status.
9. Put access to the trail behind `auditReader` using the roles in D11, and record every read of the trail.
10. Move client-reported events (if allowed under D7) into a separate store with an allow-list and a client-reported mark.
11. Wire failure handling and alerts to `alertSink` and `eventLogger` following D4 and D19; record changes to audit settings (D15).
12. Set time handling from D13 using `clockSource`, and set retention from D18 and control 15.
13. Record every exception under D21, and update the inventory of audit producers (D10).
14. Turn each line under "Verify" into an automated or manual test, including the bypass and failure tests.
15. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D22 and a list of rules marked "pending decision". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// The actor and source come from the server. The client cannot supply them.
function auditContextFor(req: Req): AuditContext {
  const actor = req.auth?.subjectId;                      // from the verified session or service credential
  return { actor: actor ?? "UNATTRIBUTED", source: trustedClientAddress(req), requestId: req.id };
}

// One record shape for every change. Values of sensitive fields are not written in clear.
async function recordChange(ctx: AuditContext, kind: string, id: string, action: AuditAction,
                            before: Row | null, after: Row | null, outcome: "ok" | "refused" | "failed") {
  const changed = diffFieldNames(before, after);
  const details = changed.map(f => ({
    field: f,
    old: isSensitive(kind, f) ? mask(before?.[f]) : before?.[f] ?? null,   // masked or hashed per policy
    new: isSensitive(kind, f) ? mask(after?.[f]) : after?.[f] ?? null,
  }));
  await auditStore.insert({ at: clock.nowUtc(), action, kind, id, details, outcome, ...ctx });   // application account: insert only
}

// A change and its record are committed together. A failed record follows the decided rule and alerts.
async function updatePerson(ctx: AuditContext, id: string, patch: Patch) {
  try {
    await db.transaction(async tx => {
      const before = await tx.find(Person, id);
      const after = await tx.update(Person, id, allowList(patch));      // only listed fields
      await recordChange(ctx, "person", id, "UPDATE", before, after, "ok");   // same transaction
    });
  } catch (e) {
    await recordAttempt(ctx, "person", id, "UPDATE", "failed");               // separate write; the attempt is kept
    alert("audit-or-write-failed");
    throw e;                                                                    // sensitive class: fail closed (D4)
  }
}

// Reads of sensitive data: one record per reveal, one per list or export with filter and row count.
async function revealField(ctx: AuditContext, kind: string, id: string, field: string) {
  await recordChange(ctx, kind, id, "REVEAL", null, null, "ok");   // written before the value is returned
  return readValue(kind, id, field);
}

// Client-reported events are stored apart, allow-listed and marked.
function acceptClientEvent(ctx: AuditContext, ev: ClientEvent) {
  if (!ALLOWED_EVENTS.has(ev.name)) throw badRequest();
  return clientEventStore.insert({ name: ev.name, source: "client-reported", actor: ctx.actor, at: clock.nowUtc() });
}
```

## Bad pattern

```typescript
// BAD: the actor comes from a header the caller can set.
const actor = req.headers["x-user-id"];                       // BAD: any caller can claim to be anyone

// BAD: only updates are logged, so creates and deletes leave nothing.
@Audited({ updatesOnly: true }) class Person {}               // BAD: no record of who created or deleted a row

// BAD: bulk and raw writes skip the recorder.
await db.query("UPDATE person SET status = 'x' WHERE ...");   // BAD: no record, no actor

// BAD: soft delete is just a column change that nothing records.
await repo.softDelete(id);                                    // BAD: removal is invisible in the trail

// BAD: the record holds sensitive values in clear text.
audit.insert({ field: "taxId", old: before.taxId, new: after.taxId });   // BAD: personal data now lives in a second place

// BAD: a failed audit write is swallowed and the action goes on.
try { await audit.insert(rec); } catch { /* BAD: silent, the action goes ahead with no record */ }

// BAD: the application account can rewrite its own history.
await db.query("DELETE FROM audit_log WHERE ...");            // BAD: writers can erase or edit records

// BAD: the client posts any event with any fields, and it is stored with the real records.
app.post("/activity", (req) => audit.insert(req.body));       // BAD: forged or oversized events pollute the trail

// BAD: log lines built from user input with no encoding.
log.info("updated " + req.body.name);                         // BAD: line breaks forge fake entries

// BAD: read access to personal data leaves no trace.
return db.find(Person, id);                                   // BAD: no record of who viewed it

// BAD: audit rows are kept with no limit and no owner, in a store anyone with database access can read.
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data.

- [ ] Creating a record of every class in scope produces one audit record with actor, action, kind, identifier, time, source and request identifier. (positive)
- [ ] Updating a record produces a record that names the changed fields, and sensitive values are masked or hashed. (positive)
- [ ] Deleting a record produces a record that identifies what was deleted, even when values are withheld. (positive)
- [ ] A soft delete and a restore each produce a record. (positive, edge)
- [ ] A bulk update, a raw query change, a scheduled job change and an import each produce records with the right actor or system identity. (positive, edge)
- [ ] A change made after an asynchronous step still carries the actor and request identifier. (edge)
- [ ] A write with no actor is recorded as unattributed and counted, not dropped. (negative, edge)
- [ ] A request that sends an actor, user or source value in a header or body does not change the recorded actor. (negative)
- [ ] A forged forwarded-address header does not change the recorded source address. (negative)
- [ ] The client cannot create, change or delete an audit record through any endpoint. (negative)
- [ ] A client-reported event outside the allow-list, or with extra fields, is refused, and accepted events are stored apart and marked client-reported. (negative, positive)
- [ ] Revealing a sensitive field, listing, searching and exporting each produce read records according to D1 and D2, with filter and row count where required. (positive)
- [ ] A refused, failed or rolled-back change to sensitive data leaves a record. (positive, edge)
- [ ] Known sensitive fields never appear in clear text in audit records or in logs after a test change. (negative)
- [ ] A name containing line breaks or log control characters is encoded, and an oversized value is cut to the limit. (negative, edge)
- [ ] With the audit store made unavailable, a sensitive class follows the decision in D4 and an alert fires. (negative)
- [ ] With the audit store made unavailable, no action completes silently on a class that D4 says must fail closed. (negative)
- [ ] When a source stops producing records, an alert fires within the documented time. (positive)
- [ ] The application database account cannot update or delete audit records. (negative)
- [ ] An administrator or developer test account cannot edit or remove a record through the application. (negative)
- [ ] Audit records appear in the separate store within the documented time. (positive)
- [ ] The tamper protection chosen in D6 detects a changed or removed test record. (negative)
- [ ] A user without a role named in D11 cannot read the trail. (negative)
- [ ] Reading the trail creates a record of that read. (positive)
- [ ] A change to the audit policy, to audit read access, or to retention creates a record. (positive)
- [ ] Switching audit writing off through configuration produces a record and an alert. (negative)
- [ ] All services record time in the format set by D13, and clocks are within the documented offset. (positive, edge)
- [ ] Audit records older than the retention period of control 15 are still present, and records inside it are not deleted. (positive, edge)
- [ ] The inventory of audit producers matches a search of the code for every table, log and event that records changes. (edge)
- [ ] Every data class in scope has a policy, and every write path found by searching the code has a class. (edge)

## Evidence for audit

- The data inventory and audit policy for each class, with owners and the reasoning.
- The recorded answers to D1 to D22 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with captures (secrets and real personal data removed), including failure and bypass tests.
- A sample of audit records (no real personal data) for a create, an update, a delete, a soft delete, a read and an export.
- The inventory of audit producers, formats, stores and access rules.
- The database permission listing showing the application account cannot update or delete audit records.
- The tamper protection configuration (D6) and a test that detects a changed record.
- A capture showing records arriving in the separate store.
- The list of roles that can read the trail and a sample of the records of those reads.
- The alert rules for failed writes, silent sources and storage fullness, with a recorded test alert.
- The clock source and time format settings (D13).
- The retention setting for audit records and the answer on erasure (D17, D18).
- The exceptions register, if any (D21).