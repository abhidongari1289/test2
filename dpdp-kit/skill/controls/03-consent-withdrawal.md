# Control 03: Allow Easy Consent Withdrawal (let a person take back a consent as easily as they gave it, and make the software stop using the data)

**DPDP:** Digital Personal Data Protection Act 2023, Section 5(1) (notice states how to withdraw), Section 6(4) (withdraw at any time, with ease comparable to giving), Section 6(5) (consequences borne by the person; earlier lawful processing unaffected), Section 6(6) (cease, and make processors cease, within a reasonable time), Section 6(7)–(9) (consent managers), Section 6(10) (burden of proof), Section 8(1), 8(2) and 8(7) (responsibility for processors, erasure after withdrawal), Section 9 (children and persons with a guardian), and Section 8(5) with the Schedule (item 1) for security safeguards. DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 3(c) (notice describes other means to withdraw), Rule 4 and First Schedule (consent manager record), Rules 10 and 11 (parent and guardian consent), Rule 14 (publish the means to exercise rights), Rule 6(1)(b), 6(1)(c), 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). **Read status:** the rows for Section 8(5), Rule 6, Rule 8(3), Rule 1 commencement and the CERT-In log rules were verified by Leela on 2026-11-27 (Auto Logout notes). The Act rows were read from a Gazette PDF on a secondary host (prsindia.org): **Leela is to verify them in a browser**. The Rules rows were read from a Gazette text on a non-government host (dpdpa.com): **TO VERIFY**. **No time limit for acting on a withdrawal was found**; the Act says "reasonable time".
**Type:** Feature
**Bindings:** `consentStore`, `purposeRegister`, `noticeRegistry`, `withdrawalService`, `withdrawalPropagator`, `processorNotifier`, `confirmationSender`, `consentHistoryView`, `assistedWithdrawalQueue`, `erasureQueue`, `eventLogger`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 01 Show Privacy Notice with Purpose, Retention, Rights; 02 Capture Consent within App; 04 Enforce Business Logic to Restrict Purpose; 13 Enable CRUD Logs; 15 Retain Logs for 12 Months; 16 Forward Logs to SIEM; 17 Enable Delete Pipeline; 18 Allow User Corrections (numbers as assigned by the lead)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building". A rule marked "legal basis TO VERIFY" depends on law that has not been confirmed in the official text.

**Plain statement:** OWASP ASVS v5.0.0 has no requirement about consent withdrawal, no WSTG test covers it, and no CWE entry names a missing withdrawal path (R-65, R-79, R-94). The withdrawal rules rest on the Act and Rules (R-01 to R-28), NIST SP 800-53 PT-4(3) and the NIST Privacy Framework, with EDPB guidance as an informative comparator only (R-54 to R-59). The security standards supply the technical checks that make the rule hold (server-side decision, flow order, transactions, logging, accessibility).

## Requirement

What the law asks: Where consent is the basis of processing, the person may withdraw it at any time, and withdrawing must be about as easy as giving it (Act s.6(4)). The notice that comes with a consent request says how to withdraw, and the Rules add that it describes any other means of withdrawing with comparable ease (s.5(1), Rule 3(c)). The person bears the consequences of withdrawing, and processing done lawfully before withdrawal stays lawful (s.6(5)). After withdrawal the fiduciary must, within a reasonable time, stop processing and make its processors stop, unless a law requires or allows the processing (s.6(6)). Data is erased when consent is withdrawn, unless a law requires keeping it (s.8(7)). The fiduciary must prove that notice was given and consent obtained (s.6(10)), and is responsible for its processors (s.8(1), s.8(2)). A child's or a guarded person's consent comes from a parent or guardian (s.9, Rules 10, 11). A person may also withdraw through a registered consent manager (s.6(7)–(9)). It must keep reasonable security safeguards, which include access control and logs (s.8(5), Rule 6(1)(b), (c), (e)). Legal basis for every sentence in this paragraph beyond s.8(5), Rule 6, Rule 8(3) and commencement: TO VERIFY.

What the control means in the app: A person can see every consent they gave and withdraw any of them in the same place and with no more effort than it took to give it. Each withdrawal is stored as a new record with proof, is confirmed, and takes effect in every flow that depends on it: the application, scheduled and queued work, processors and partners. What stops, what continues because a law requires it, and what the person gives up are written down and shown. The data collected under the consent follows the retention and erasure rules. An auditor can pick any consent, find the withdrawal route, replay a test withdrawal, and see the record, the stopped flows and the processor notice.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 15). The defaults are proposals, not decisions.

- **D1 Is the mandatory notice a withdrawable consent** (J-01; R-08, R-06, R-35). Options: treat as consent with an in-app withdrawal route / treat as a notice, with a separate in-app "stop using the service" request / a grievance route only. Default if the team has no preference: a separate in-app request that stops optional processing at once and starts the service-ending process for core data, because the Act asks for ease where consent is the basis, and whether the notice is a consent is a legal call. **Legal question for the lead, TO VERIFY.**
- **D2 What must stop for core service data** (J-02; R-10, R-09, R-13, R-36; Purpose J-08). Options: messages only / optional processing and sharing / everything not required by law, with the person told what ends. Default if the team has no preference: everything not required or allowed by law, with each continuing use listed with its legal basis, because the Act says stop unless a law requires or allows it. **Legal, TO VERIFY.**
- **D3 Time to stop** (J-03; R-10, R-28). Options: on the next use of the data / within a stated number of hours / within a stated number of days. Default if the team has no preference: on the next use for anything the application controls, and within a stated number of hours for processors, because "reasonable time" has no number in the sources read, and a live check makes the first part free. **Rules period TO VERIFY.**
- **D4 How processors and partners are told** (J-04; R-10, R-15, R-50, R-51). Options: automatic message with a stored record and acknowledgement / manual ticket with a stored record / contract only. Default if the team has no preference: automatic message with a stored record and a tracked acknowledgement, because the fiduciary answers for processors and needs proof.
- **D5 Backups, archives, indexes and caches** (J-05; R-14; Task 17 R-27). Options: left until the normal cycle / excluded from use and re-checked on restore / purged on a schedule. Default if the team has no preference: excluded from use, with a rule that a restore re-applies all withdrawals, because the sources give no general backup rule and erasure of backups is rarely immediate.
- **D6 Children, guardians and representatives** (J-06; R-18, R-23, R-24, R-19, R-58). Options: guardian account only / guardian through an assisted channel with proof / not supported yet. Default if the team has no preference: guardian through an assisted channel with identity proof, recorded, because the sources require the parent or guardian to act but give no product pattern. **Legal, TO VERIFY.**
- **D7 Assisted withdrawal** (J-07; R-54, R-20). Options: in-app only / an extra channel (phone, email, desk) with an identity check and a record / an assisted channel for every channel that can give consent. Default if the team has no preference: an extra channel with an identity check, a record, and the same effect as the in-app route, because EDPB says a phone-only route is not enough when giving was one click, and an assisted route helps people who cannot use the app.
- **D8 Confirmation to the person** (J-08; R-37, R-85). Options: none / on screen only / on screen plus a message to a contact held. Default if the team has no preference: on screen plus a message, stating what stopped and when, because no source requires it but proof of delivery helps the fiduciary carry the burden of proof.
- **D9 Whether withdrawal starts erasure** (J-09; R-14, R-16; Task 17). Options: a review ticket / an automatic entry in the erasure queue / only when the purpose ends. Default if the team has no preference: an automatic entry in the erasure queue with a legal-hold check, because the Act says erase on withdrawal unless a law requires keeping. **Period in s.8(8) TO VERIFY.**
- **D10 Wording of consequences** (J-10; R-09, R-57, R-42). Options: one generic line / per-purpose neutral text / per-purpose neutral text with a link to the notice. Default if the team has no preference: per-purpose neutral text with a link to the notice, because the person bears the consequences and must be able to weigh them, and EDPB asks for neutral wording.
- **D11 Withdrawal from a message** (J-11; R-54). Options: none / a link in each consent-based message that opens the withdrawal page / a one-step link that withdraws that purpose. Default if the team has no preference: a link that opens the withdrawal page for that purpose, because it keeps the same interface and avoids accidental withdrawal by link scanners.
- **D12 Grain and effort** (J-12; R-38, R-54). Options: per purpose and channel / per purpose / also "withdraw all" with per-purpose control. Default if the team has no preference: per purpose and channel, plus "withdraw all optional", with no more steps than the grant, because tailored consent is a NIST enhancement and the ease rule is about effort.
- **D13 Re-authentication** (J-13; R-78, R-08). Options: none beyond the session / a re-check for sensitive purposes / always. Default if the team has no preference: none beyond the signed-in session, because extra steps work against the ease rule.
- **D14 Re-consent and states** (J-14; R-12). Options: allow at once / allow after a stated period / only through a new request. Default if the team has no preference: allow at once through the normal grant, keeping "denied" and "withdrawn" as separate recorded states, because history is the proof.
- **D15 Employer or HR role** (J-15). Options: no visibility / counts only / a named list for a defined purpose. Default if the team has no preference: counts only, because no source asks the employer to know who withdrew, and purpose and role rules apply.
- **D16 Consent manager integration** (J-16; R-11, R-22, R-27). Options: not planned / accept withdrawals from a registered manager when one exists / plan for it now. Default if the team has no preference: record the decision and keep the consent record able to take a source channel for a manager, because the Rules for managers start one year after publication.
- **D17 Retention of consent evidence** (J-17; R-31, R-22, R-55). Options: one year (logs) / a longer stated period / the seven years a consent manager keeps. Default if the team has no preference: the longer of one year and the period needed to defend claims, set with legal counsel, because the sources give one year for logs, seven years for managers, and "no longer than needed" for proof. **Legal, TO VERIFY.**
- **D18 Availability and boundary** (J-18; R-08). Options: the withdrawal route is always on / it can be turned off by a build setting; and one control owns withdrawal logic and links to the notice, capture, purpose, erasure, correction and log controls / each keeps its own. Default if the team has no preference: always on, and this control owns withdrawal while the others keep their own numbers, because ease is a legal duty and every rule should have one owner. Also decide the target ASVS level for the by-analogy rows (L1 / L2 / L3); default L2.

## Rules

**Findability and effort**
- Every consent MUST have a withdrawal route in the same interface where it was given. (R-54, R-08, R-20; legal basis TO VERIFY)
- Withdrawing MUST NEVER take more steps than giving, and MUST NEVER ask for a reason. (R-08, R-54, R-57; legal basis TO VERIFY)
- The withdrawal route MUST be reachable from the place where the person manages their account. (R-08, R-57)
- The withdrawal route MUST NEVER be removable by a build, environment or feature setting while consents exist. (R-08; see D18)
- The notice MUST say how to withdraw and describe any other means offered. (R-02, R-20; legal basis TO VERIFY)
- The withdrawal control MUST work from a keyboard, be labelled with its purpose, expose its on/off state to assistive technology and meet the minimum target size. (R-81 to R-84)

**Granularity and state**
- Each purpose, and each channel where channels differ, MUST be withdrawable on its own. (R-38, R-47; see D12)
- A withdrawal MUST be stored as a new record with person, purpose, time, channel, notice version and evidence, and an earlier record MUST NEVER be changed or deleted. (R-12, R-55, R-60, R-76)
- "Denied" and "withdrawn" MUST be separate recorded states. (R-12; see D14)
- The current state MUST be read from the newest record at the moment of use, and MUST NEVER be taken from a copy that can lag. (R-68, R-75)
- Several withdrawals in one request MUST be saved all together or not at all. (R-70)
- The server MUST decide the consent state, and the client MUST NEVER supply the state or the person's identity. (R-67, R-68, R-89)
- A person MUST be able to read and change only their own consent. (R-67, R-90)
- A person MUST be able to see the history of their grants, denials and withdrawals with date, time and purpose. (R-12, R-22)

**Consequences and confirmation**
- The person MUST be told, before or at withdrawal, what will stop and what may end, in neutral words. (R-09, R-42, R-57; see D10)
- Withdrawal MUST NEVER lower a service level or add a penalty beyond the consequence the notice states. (R-56, R-09)
- The person MUST receive a confirmation as decided in D8. (R-37, R-85; see D8)

**Propagation**
- After withdrawal, every flow that depends on the consent MUST stop within the time set in D3. (R-10; legal basis TO VERIFY)
- Queued, scheduled and retried work created before the withdrawal MUST check the state at the time of use. (R-10, R-68)
- Processors and partners MUST be told to stop, and the notice and any acknowledgement MUST be recorded. (R-10, R-15, R-50, R-51; see D4; legal basis TO VERIFY)
- Processing that continues because a law requires or allows it MUST be listed with its basis, MUST be limited to what that law needs, and MUST be shown to the person. (R-10, R-13; see D2; legal basis TO VERIFY)
- Copies to other recipients and generic send routes MUST apply the same check. (R-10, R-91)
- Data used for the withdrawn purpose MUST NEVER be reused for another purpose without a new ground. (R-43, R-46)
- Backups, archives, indexes and caches MUST follow the rule chosen in D5. (R-14; see D5)

**Mandatory notice, other people and channels**
- The route to stop using the service MUST be stated in the notice, and its use MUST be written to the consent record. (R-02, R-20, R-26; see D1)
- Withdrawal for a child or a guarded person MUST follow D6 and MUST verify the parent or guardian. (R-18, R-23, R-24; see D6; legal basis TO VERIFY)
- An assisted channel MUST check identity, MUST record the request and MUST apply the withdrawal exactly as the in-app route does. (R-54, R-12; see D7)
- Employer, HR and support roles MUST NEVER withdraw or change a person's consent unless D15 or D7 allows it, and every such act MUST be recorded with the actor. (R-67, R-12)
- A link or reply in a message that withdraws consent MUST be tied to the person and purpose, MUST NEVER be guessable, and MUST follow D11. (R-54, R-89)

**Follow-up on data**
- Withdrawal MUST start the follow-up chosen in D9 under the erasure control. (R-14, R-16; see D9; legal basis TO VERIFY)
- Data kept after withdrawal for a legal reason MUST carry the reason and a review date. (R-14, R-44)
- The consent record MUST be kept for the period in D17 and then removed or reduced to the minimum proof. (R-31, R-55, R-44; see D17)

**Logging, security and evidence**
- Every withdrawal MUST be logged with actor, action, purpose, channel and time, with no contact details and no message content in the log. (R-71, R-72, R-76)
- Logs of consent changes MUST be kept at least one year and at least 180 days within India. (R-30, R-31, R-33)
- Log times MUST come from synchronised clocks. (R-32)
- Consent records and their logs MUST be protected from change and access outside the roles that need them. (R-74, R-29, R-30)
- A failed or partial propagation MUST raise an alert, MUST be retried, and MUST show as open until confirmed. (R-73; Task 13 R-45)
- A change to the purposes a consent covers MUST be audited and MUST follow the notice-change rule from the purpose control. (R-43, R-71)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks; every place consent and notice state is stored and in what form (append-only or overwritten); every route and screen that grants or withdraws consent, and the steps each takes; where each is reachable and whether a setting can hide it; every flow that depends on a consent (messages, partner sharing, AI or analytics calls, exports, reports, scheduled and queued jobs) and whether it reads the state at use; every processor and partner and how each could be told to stop; how a person asks to stop the whole service today; whether children, guardians or representatives are handled; every copy, secondary recipient and generic send route; where logs go and for how long. Resolve each binding name in `.dpdp-kit/project-bindings.md` to a real file or service, and ask the user each question under "Decide before building" that is still open. Do not guess.
2. Build the **inventory**: every consent, the purposes it covers, the flows that depend on it, the processors and partners, and the legal ground for any processing that continues after withdrawal, in a table. Mark each row confirmed or not by the owner.
3. Make `consentStore` append-only with states granted, denied and withdrawn, and the fields in the rules (D14, D17). Add a separate record for the notice and for the "stop the service" request (D1).
4. Build `withdrawalService`: it takes the person from the session, checks the consent is currently granted, writes the new record in a transaction, and triggers the steps below. Apply D12 for grain and D13 for re-authentication.
5. Build the **withdrawal screen** in the same interface as the grant, with the consequence text from D10, the history from `consentHistoryView`, and the accessibility rules. Keep it free of build-time switches (D18).
6. Make every dependent flow read the state at the moment of use through one shared check; put queued, scheduled and retried work behind it; put copies and generic send routes behind it.
7. Build `withdrawalPropagator` following D2, D3 and D4: stop dependent flows, notify processors and partners through `processorNotifier`, record the notice and acknowledgement, and re-apply withdrawals on restore (D5).
8. Build `confirmationSender` following D8, and the message-link path following D11 if chosen.
9. Build `assistedWithdrawalQueue` following D6, D7 and D15: identity check, record, same effect, actor logged.
10. Connect withdrawal to the erasure control through `erasureQueue` following D9, with a legal-hold check and a reason and review date for data kept.
11. Send withdrawal events, propagation results and failures to `eventLogger` without personal data; wire alerts to `alertSink`; set retention as in the logs controls and D17.
12. Make the notice (control 01) and the capture screen (control 02) read the same purpose list so the withdrawal text, the notice and the record agree.
13. Turn each line under "Verify" into an automated or manual test, including the negative and edge tests.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D18 and a list of rules marked "pending decision" or "legal basis TO VERIFY". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// Append-only consent record. The newest row per (person, purpose, channel) is the current state.
type State = "granted" | "denied" | "withdrawn";

async function withdraw(session: Session, purposeId: string, channel: string): Promise<void> {
  const personId = session.personId;                                              // from the session, never from the body

  await db.transaction(async (tx) => {                                            // all-or-nothing
    await tx.lockPerson(personId);                                                // one writer at a time
    const current = await consentStore.latest(tx, personId, purposeId, channel);
    if (current?.state !== "granted") throw new Conflict("nothing to withdraw");

    await consentStore.append(tx, {                                               // new row, never an update
      personId, purposeId, channel, state: "withdrawn" as State,
      noticeVersion: await noticeRegistry.currentVersion(),
      source: session.channel, evidence: session.evidence, at: clock.now(),
    });
    await propagationQueue.enqueue(tx, { personId, purposeId, channel });         // same transaction as the record
  });

  eventLogger.write({ type: "consent-withdrawn", purposeId, channel, actor: "self" });   // no contact details
}

// Every dependent flow reads the live state at the moment of use.
async function mayUse(personId: string, purposeId: string, channel: string): Promise<boolean> {
  const s = await consentStore.latest(db, personId, purposeId, channel);         // not a cached copy
  return s?.state === "granted";                                                  // missing or ambiguous means no
}

// The propagator stops flows, tells processors, records the acknowledgement and starts follow-up.
async function propagate(job: PropagationJob): Promise<void> {
  await dependentFlows.stop(job.personId, job.purposeId);                         // D2
  for (const p of await processors.forPurpose(job.purposeId)) {
    const receipt = await processorNotifier.send(p, job);                         // D4
    await consentStore.recordNotice(job, p, receipt);                             // proof of the instruction
  }
  await confirmationSender.send(job.personId, job.purposeId);                     // D8
  await erasureQueue.scheduleWithLegalHold(job.personId, job.purposeId);          // D9
}
```

## Bad pattern

```typescript
// BAD: withdrawal is a form, a phone call or an email while giving was one tick.
//      (the person must write to an officer to stop a purpose they ticked in one click)

// BAD: withdrawal only flips a flag that one sender reads.
person.marketingOptIn = false;                       // BAD: partners, exports and reports ignore it

// BAD: the earlier grant is overwritten, so the proof is gone.
consent.acceptedAt = null; consent.version = null;   // BAD: no record of what was agreed or when it changed

// BAD: the client says what the state is.
if (req.body.consent === "withdrawn") { stopSending(req.body.personId); }   // BAD: any caller, any person

// BAD: the withdrawal path can be switched off by a build setting.
if (config.FEATURE_CONSENT_PAGE) { app.get("/consent", showConsentPage); }  // BAD: no path when the setting is off

// BAD: the state is read from a cache that updates later.
const ok = cache.get(`consent:${personId}`) ?? true;  // BAD: stale, and the default is yes

// BAD: queued work was prepared before the withdrawal and sends without re-checking.
for (const m of preparedBatch) mailer.send(m);        // BAD: nobody checks consent at send time

// BAD: the processor is never told.
await consentStore.append({ personId, purposeId, state: "withdrawn" });     // BAD: the partner keeps using the data

// BAD: withdrawal saved first, propagation hoped for later, with no retry or alert.
await consentStore.append(row); fireAndForget(propagate(row));              // BAD: a failure is silent

// BAD: scary text that pushes the person out of withdrawing.
alert("You will lose everything and may be penalised!");                    // BAD: not a neutral consequence statement

// BAD: the link in a message withdraws for anyone who can guess it.
app.get("/unsubscribe/:personId", (req) => withdrawAll(req.params.personId)); // BAD: guessable, no tie to the person
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never run against production.

- [ ] For each consent, a withdrawal route exists in the same interface where the consent is given. (positive)
- [ ] The number of actions to withdraw is not greater than the number to give. (positive)
- [ ] Withdrawing does not ask for a reason, a call, a form or an email. (negative)
- [ ] The withdrawal route is still present when each build or environment setting is switched off. (negative, edge)
- [ ] The notice names the withdrawal route and any other means offered. (positive)
- [ ] The withdrawal control works by keyboard, has a purpose label, announces its on/off state and meets the target size. (positive)
- [ ] Each purpose, and each channel where it differs, can be withdrawn without affecting the others. (positive)
- [ ] A withdrawal adds a new record with person, purpose, time, channel, notice version and evidence, and the earlier record is unchanged. (positive)
- [ ] The application cannot update or delete a consent record. (negative)
- [ ] A withdrawal of a consent that was never granted is refused and writes nothing. (negative, edge)
- [ ] "Denied" and "withdrawn" appear as separate states in the history. (positive)
- [ ] A request that supplies the consent state or another person's id in the body is ignored or refused. (negative)
- [ ] One person cannot read or change another person's consent. (negative)
- [ ] Two changes in one request are saved together; if one fails, neither is saved. (negative, edge)
- [ ] Two tabs saving at once do not interleave. (edge)
- [ ] The history shows grants, denials and withdrawals with date and purpose. (positive)
- [ ] The consequence text is shown before or at withdrawal and is neutral. (positive)
- [ ] After withdrawal the person receives the confirmation chosen in D8. (positive)
- [ ] After withdrawal, a flow that depends on the consent does not run on its next attempt, including work queued before the withdrawal. (negative, edge)
- [ ] A second attempt in the same minute is also refused. (negative, edge)
- [ ] A copy recipient and a generic send route obey the withdrawal. (negative)
- [ ] An essential or legally required flow still runs after withdrawal, and is listed with its basis. (positive, edge)
- [ ] The processor and partner list for the purpose shows a stored notice and an acknowledgement for the withdrawal. (positive)
- [ ] A failed processor notice raises an alert, is retried and shows as open. (negative)
- [ ] After a restore from backup, the withdrawals recorded since the backup are applied again before any use. (edge)
- [ ] The cache or copy of the state, if any, cannot let a withdrawn use through. (negative, edge)
- [ ] A withdrawal starts the follow-up chosen in D9, and data kept for a legal reason shows its reason and review date. (positive)
- [ ] The route to stop using the service exists, is in the notice, and writes a record. (positive)
- [ ] A guardian withdrawal for a child or guarded person follows D6 and checks the guardian. (positive, negative)
- [ ] An assisted withdrawal checks identity, writes a record with the actor, and has the same effect. (positive, negative)
- [ ] HR and support roles cannot change a person's consent unless D15 or D7 allows it. (negative)
- [ ] A guessed message link cannot withdraw another person's consent. (negative)
- [ ] The log entry for a withdrawal has actor, action, purpose, channel and time and no contact details or message content. (positive)
- [ ] Consent logs and records are not writable by ordinary roles. (negative)
- [ ] Log retention is at least one year and at least 180 days in India; server clocks are synchronised. (positive)
- [ ] A person with no consent record at all is treated as "no consent" for optional uses, with no unrecorded legacy exception. (edge)

## Evidence for audit

- The inventory table (consent, purposes, dependent flows, processors, partners, ground for any continuing processing).
- The recorded answers to D1 to D18 from `.dpdp-kit/project-bindings.md`, with who decided and when (including the legal answers for D1, D2, D6, D9 and D17).
- Screenshots or recordings of the grant and the withdrawal for one test consent, with the number of actions counted for each.
- The notice text showing how to withdraw and any other means, with its version.
- A sample of consent records for a test person showing grant, withdrawal, denial, notice version and evidence fields.
- Test output for every "Verify" item, including the queued-work, processor and restore tests, with secrets removed.
- A sample of withdrawal, propagation and failure log lines (no personal data) and the alert rule with a recorded test alert.
- The processor and partner list with the stored withdrawal notice and acknowledgement for a test withdrawal, and the contracts or contract references.
- The list of continuing processing after withdrawal with each legal basis, reason and review date.
- The erasure queue entry or review ticket created by a test withdrawal.
- The assisted-channel procedure and a sample record, if D7 chose one.
- The log retention setting, the consent-record retention decision and the clock synchronisation setting.
- The compliance report from the last implementation step (rule, status, file).