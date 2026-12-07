# Control 18: Allow User Corrections (let a person fix their own data, safely, traceably and on time)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified for the Auto Logout control and carried into `04-research-notes.md` here as R-55 to R-58. **The provisions that are the heart of this control are NOT verified:** accuracy of data (Act s.8(3)), the right to correction and erasure (s.12), how the right is exercised and the response time, grievance redressal (s.13), erasure and processors (s.8(7)), and the right to information (s.11). They are rows R-59 to R-65 and are TO VERIFY. This card therefore states no response time and no legal duty to pass corrections on. Breach notification is not cited (R-65, TO VERIFY).
**Type:** Feature
**Bindings:** `correctionRequestService`, `correctableFieldRegistry`, `recordOwnershipGuard`, `identityVerifier`, `approvalWorkflow`, `correctionApplier`, `correctionHistoryStore`, `historyEncryptor`, `notificationSender`, `dueDateTracker`, `eventLogger`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 17 Enable Delete Pipeline (numbers as assigned in the task list)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)), with logs, access control and monitoring as in Rule 6(1)(b), 6(1)(c) and 6(1)(e), and logs of processing kept for at least one year (Rule 8(3)). A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The Act also gives the person rights about accuracy, correction and erasure and requires a grievance route. **The text of those provisions has not been read for this card (R-59 to R-62, TO VERIFY).** The mapping of this control to Section 8(5) and Rule 6(1) is an interpretation to confirm with legal advice.

What the control means in the app: A person can ask to correct or update their own data, and can only ever touch their own record. Which fields are changed at once, which need review, and which cannot be changed is written down per field and enforced on the server. Changes to sign-in and recovery details need proof from the current contact. Every request has a reference, an owner, a due date and a recorded outcome, and the person is told. An approved change is applied by a defined step, reaches every copy, and leaves a protected record of the old value, new value, reason, requester, reviewer and times. An auditor can see the field rules, the history, the refusals and the test results.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 7). The defaults are proposals, not decisions.

- **D1 Self-service or request-based, per field** (R-02, R-05, R-59, R-60). Options: every field by request with review / low-risk fields at once and the rest by request / everything at once. Default if the team has no preference: low-risk fields at once with a logged record, all identity, contact and insurer-related fields by request, because no source says which fields, and the law on accuracy is unread.
- **D2 Identity verification for email, phone and other sign-in or recovery details** (R-42, R-43). Options: code to the current contact plus the new contact / re-entry of the current password / review by staff / none. Default if the team has no preference: a code to the current contact and a code to the new contact before the change applies, because OWASP asks that a change of an authorisation credential be approved with the current one.
- **D3 Approval** (R-13, R-08). Options: one reviewer other than the requester / two reviewers for sensitive fields / automatic for low-risk fields. Default if the team has no preference: one reviewer other than the requester, and two for fields chosen in D4, because ASVS asks for multi-user approval only for high-value flows (L3) and does not say what counts.
- **D4 Fields that cannot be corrected, or go to another party** (R-02, R-05). Options: a list of immutable fields, a list of insurer-controlled fields with a route to the insurer, and derived fields recalculated by the system / one list only. Default if the team has no preference: all three lists, written per field, because the product already has the categories and uses only one.
- **D5 Applying the change and passing it on** (R-10, R-12, R-63). Options: an automatic step on approval / a manual step by staff with a recorded time / both. And whether processors and partners are informed. Default if the team has no preference: an automatic, transactional step on approval that records the time, plus a list of copies and processors to update, because no source covers applying and the law on processors is unread.
- **D6 Response time and escalation** (R-61, R-62). Options: the time set by the Rules once read / a shorter internal target / none until verified. Default if the team has no preference: do not state a number until Leela confirms the Rule; track a due date from the day of receipt and an escalation route.
- **D7 What history keeps** (R-14, R-17, R-18, R-20, R-52, R-57). Options: old and new values encrypted / hashes only / field names and times only. Default if the team has no preference: old and new values encrypted with a managed key, with a retention period decided under control 15, because minimisation and log protection pull against keeping full values.
- **D8 Direct edit beside the request path** (R-05, R-36). Options: one path for each field / both paths with equal checks / direct edit only for low-risk fields. Default if the team has no preference: one path for each field, because the weaker path decides the strength of the control.
- **D9 Who may edit** (R-04, R-05). Options: the person only / the person, and staff on their behalf with a record / HR for company records / partners. Default if the team has no preference: the person, and staff only through the same request with a logged reason, because ASVS asks for explicit permission per record and field.
- **D10 Rejection and escalation** (R-62). Options: a written reason always shown to the person / a reason on request / none. Default if the team has no preference: a written reason always shown, and a route to raise a grievance, because the reason is the person's only basis to dispute.
- **D11 Dependents and people who do not sign in** (R-05). Options: the account holder may correct for dependents / staff only / not supported. Default if the team has no preference: the account holder through the same request path, because no source covers them.
- **D12 Evidence** (R-18; upload rules not researched). Options: document required for the listed fields / not required / required for high-risk fields only. Default if the team has no preference: required for the fields under D1 that go by request, kept only as long as needed and checked as belonging to the requester.
- **D13 Key lifecycle** (R-24, R-25, R-45, R-46). Options: key identifier stored with each value and scheduled rotation / single key / provider-managed. Default if the team has no preference: a key identifier with each value and scheduled rotation, because a single key without an identifier cannot be replaced.
- **D14 ASVS level** (R-13, R-17, R-21). Options: L1 / L2 / L3. Default if the team has no preference: L2, and note R-13 and R-17 as L3 targets.
- **D15 Boundary with other controls.** Options: this control owns correction rules and history, 13 owns audit logging, 15 owns retention, 17 owns deletion, 12 owns request limits / each keeps its own. Default if the team has no preference: the first, because every rule should have one owner.

## Rules

**Who and what**
- A person MUST be able to read and change only their own record, decided on the server from the signed-in identity. (R-04, R-28, R-29, R-37 to R-39)
- The identity used for the check MUST NEVER come from a request value the caller can change, and a missing identity MUST deny the request. (R-38, R-27)
- Every route that creates, reads, changes or decides a correction MUST check the caller's right to that request. (R-03, R-28, R-31)
- A reference to a record MUST NEVER be accepted without checking that the caller may use it. (R-37, R-39)
- A response about a record the caller may not see MUST be the same as for a record that does not exist, where existence is sensitive. (R-40)

**Fields**
- Each field MUST have a documented rule: at once, by request, insurer-controlled, derived or not correctable. (R-02, R-05; see D1, D4)
- The server MUST accept only fields on the allow list and MUST NEVER rely on a block list alone. (R-33 to R-35)
- The allow list MUST NEVER replace the ownership check. (R-36)
- Values MUST be validated on the server, not only in the browser. (R-06, R-30)
- The same field MUST NEVER be weaker on one route than on another. (R-05, R-36; see D8)

**Identity and approval**
- A change to a sign-in or recovery detail MUST be confirmed with the current credential or a code to the current contact. (R-42, R-43; see D2)
- Staff MUST NEVER approve a request they raised. (R-13; see D3)
- Requests for the fields named in D3 MUST have two reviewers. (R-13; see D3, depends on L3 row)
- Staff access to requests MUST follow explicit permissions per record and field. (R-04, R-05, R-26)

**Applying and history**
- An approved request MUST be applied by a defined step that records the time and the actor. (R-10, R-19; see D5)
- Applying MUST be one transaction: all fields change or none. (R-12)
- A rejected request MUST record a reason. (R-62, depends on unverified law; see D10)
- Old value, new value, reason, requester, reviewer, source and times MUST be recorded for every correction. (R-19, R-47)
- Personal values MUST NEVER be written in plain text to logs. (R-20, R-50, R-53)
- History records MUST be protected from change and from unauthorised reading. (R-23, R-52)
- Values in history MUST be encrypted under a key with a documented lifecycle and an identifier stored with each value. (R-24, R-25, R-45; see D13)
- A failed decrypt MUST raise an alert and MUST NEVER be silently shown as empty. (R-52; CWE-354 in notes section 4)
- A confirmation, a decision and a rejection reason MUST be sent to the person. (R-62, depends on unverified law; see D10)

**Deadlines and propagation**
- Every request MUST have a reference, an owner and a due date. (R-61; depends on unverified law; see D6)
- Overdue requests MUST be visible to a responsible person. (R-61, R-62)
- An approved correction MUST reach every copy and every processor that holds the data. (R-63, depends on unverified law; see D5)

**Logging and abuse**
- Failed access attempts and rejected requests MUST be logged without personal values. (R-21, R-22, R-51)
- Changes of sensitive data MUST produce a logged event with actor and time. (R-19, R-47, R-48)
- Request creation MUST be rate-limited. (see control 12)

**Testing**
- Tests MUST use accounts with different scopes and try to read or change another person's record. (R-41)

## Implementation steps

1. Write the field register (`correctableFieldRegistry`): for each field, its rule, validation, approval level and owner of the source of truth.
2. Add `recordOwnershipGuard` to every route and make it deny when identity is missing.
3. Build `correctionRequestService`: create, track, decide, with a reference and due date (`dueDateTracker`).
4. Add `identityVerifier` for sign-in and recovery details.
5. Build `approvalWorkflow` with requester separation and the second approver for chosen fields.
6. Build `correctionApplier` as one transaction, recording time and actor, then list copies and processors to update.
7. Store history in `correctionHistoryStore` with `historyEncryptor` and a key identifier on each value.
8. Remove or equalise any second route for the same fields.
9. Send messages through `notificationSender` on receipt, decision and rejection with reason.
10. Emit events through `eventLogger` without personal values.
11. Add tests for ownership, field allow list, identity proof, approval separation, apply and history.
12. Add monitoring for overdue requests and failed decrypts.

## Correct pattern

```typescript
// Ownership from the session, field allow list, one transaction, history recorded.
async function applyCorrection(session: Session, requestId: string) {
  const req = await repo.findOwned(requestId, session.userId); // id + owner
  if (!req) throw new NotFound();
  const rule = registry.get(req.field);
  if (!rule || rule.mode === 'immutable') throw new Forbidden();
  if (req.requesterId === session.reviewerId) throw new Forbidden(); // separation
  await db.transaction(async (tx) => {
    await tx.update(req.recordId, { [req.field]: validate(rule, req.newValue) });
    await history.append(tx, {
      actor: session.reviewerId, at: clock.now(),
      old: encrypt(req.oldValue, keyId), new: encrypt(req.newValue, keyId),
    });
  });
  await events.log('correction.applied', { requestId }); // no values
}
```

## Bad pattern

```typescript
// BAD: record id from the URL, no owner check, plain values logged
app.put('/employee/:id', async (req) => {
  const row = await repo.findById(req.params.id);   // BAD: any id works
  await repo.update(row, req.body);                 // BAD: no allow list
  logger.info('updated', req.body);                 // BAD: personal values in log
});
```

## Verify

- [ ] As person A, change or read a request of person B by id; the answer is the same as for a missing record. (R-37, R-40)
- [ ] Call every correction route with the identity missing; each denies. (R-38)
- [ ] Send a field not on the allow list; it is refused. (R-34)
- [ ] Send an invalid value directly to the server; it is refused. (R-30)
- [ ] Change an email or phone without proof from the current contact; it is refused. (R-42)
- [ ] Approve your own request; it is refused. (R-13)
- [ ] Approve a request and confirm the record changed once, with time and actor, or not at all on failure. (R-10, R-12)
- [ ] Open the history of a correction; old value, new value, reason, requester, reviewer and times are present. (R-19)
- [ ] Search logs and audit tables for personal values; none are present in plain text. (R-20)
- [ ] Break the key on a test copy; an alert is raised. (R-45)
- [ ] Check a request with a due date; overdue ones appear on the monitoring view. (R-61, depends on unverified law)
- [ ] Reject a request; the person receives the reason. (R-62, depends on unverified law)
- [ ] Check that a corrected value appears in every copy and in processor feeds. (R-63, depends on unverified law)

## Evidence for audit

- The field register with each rule and its approval level.
- A sample correction history record with sensitive values redacted.
- Test results for ownership, allow list, identity proof and approval separation.
- A sample of rejected-access and rejected-request log events without personal values.
- The key lifecycle document and a rotation record.
- The overdue-request report with due dates.
- Signed decisions for D1 to D15 in the project bindings file.