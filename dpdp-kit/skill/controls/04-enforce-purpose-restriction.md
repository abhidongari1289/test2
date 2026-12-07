# Control 04: Enforce Business Logic to Restrict Purpose (use personal data only for the purpose it was collected for, and make the software refuse anything else)

**DPDP:** Digital Personal Data Protection Act 2023, Section 2(za) (specified purpose), Section 4 (grounds for processing), Section 5 (notice), Section 6 (consent and its withdrawal), Section 7 (certain legitimate uses), Section 8(1), 8(2), 8(7) and 8(8) (responsibility, processors, erasure when the purpose ends), and Section 8(5) with the Schedule (item 1) for security safeguards. DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), 6(1)(c), 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). **Read status:** the rows for Section 8(5), Rule 6, Rule 8(3) and commencement were verified by Leela on 2026-11-27 (Auto Logout notes). The rows for Sections 2(za) and 4–8 were read from a Gazette PDF on a secondary host (prsindia.org) and **Leela is to verify them in a browser**. The Rules on notice, consent managers and the period under Section 8(8) were not opened (**TO VERIFY**).
**Type:** Feature
**Bindings:** `purposeRegister`, `flowPurposeMap`, `purposeCheck`, `consentStore`, `noticeRegistry`, `messageClassifier`, `recipientRegistry`, `reasonRecorder`, `withdrawalPropagator`, `eventLogger`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 05 Remove Unnecessary Fields, 07 Implement Role-Based Access, 08 Unique IDs Only, 12 Enable Rate Limits, 13 Enable CRUD Logs, 14 Track Failed Attempts, 15 Retain Logs for 12 Months, 17 Enable Delete Pipeline, 18 Allow User Corrections (numbers as assigned by the lead)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building". A rule marked "legal basis TO VERIFY" depends on law that has not been confirmed in the official text.

**Plain statement:** no security standard read for this control (ASVS, OWASP API Top 10, WSTG, CWE) contains a requirement to use data only for a stated purpose (R-62). The purpose rule rests on the law (R-01 to R-17), NIST SP 800-53 PT-2 and PT-3, the NIST Privacy Framework and the OECD principles. The security standards supply the technical checks that make the rule hold (trusted-layer enforcement, flow order, limits, access rules).

## Requirement

What the law asks: A Data Fiduciary may process personal data only for a lawful purpose, on consent or on one of the listed legitimate uses (Act s.4(1)). The notice that comes with a consent request states the data and the purpose (s.5(1)), and the "specified purpose" is the one in that notice (s.2(za)). Consent must be specific, for the specified purpose, and limited to the data necessary for it (s.6(1)). A person may withdraw consent, after which the fiduciary and its processors stop processing unless the law says otherwise (s.6(4)–(6)). Data is erased when consent is withdrawn or when it is reasonable to assume the purpose is no longer served, unless a law requires keeping it (s.8(7)), and the Rules set a period after which a purpose is deemed ended (s.8(8)). The fiduciary is responsible for its processors and must prove notice and consent (s.8(1), s.8(2), s.6(10)). It must also keep reasonable security safeguards, which include access control and logs (s.8(5), Rule 6(1)(b), (c), (e)). Legal basis for every sentence in this paragraph beyond s.8(5) and Rule 6 and Rule 8(3): TO VERIFY.

What the control means in the app: Every kind of personal data has a written purpose in a register that the code reads. Every flow that reads, sends, exports or shares personal data declares its purpose, and a shared check in the trusted server layer refuses the flow when the purpose does not match the data, the person's consent or the role. Consent and notice are recorded per purpose with evidence. Withdrawal reaches every flow that depends on it, including processors. A new use of existing data is reviewed before release. An auditor can pick any flow, find its purpose in the register, see the check in the code, and see a log of refusals.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 15). The defaults are proposals, not decisions.

- **D1 What counts as one purpose** (J-01; R-06, R-62). Options: broad, such as "insurance administration" / per service, such as enrolment, claims, notifications / per data use, one per flow. Default if the team has no preference: per service, with a list of data uses under each, because the Act asks for "specific" and a broad purpose cannot be enforced while a per-flow purpose is expensive to keep current.
- **D2 Form of the purpose register** (J-02; Task 12 R-30, R-31). Options: a controlled document / a configuration table that code reads / both, with the document generated from the table. Default if the team has no preference: both, generated from one source, because NIST asks to document purposes and track them with automation and two hand-kept copies drift.
- **D3 Sharing as its own purpose** (J-03; R-04, R-14). Options: part of the main purpose / listed per recipient inside the main purpose / separate purpose with separate consent. Default if the team has no preference: listed per recipient inside the main purpose, with each recipient's data and reason written down, because the notice must state the purpose and the fiduciary answers for processors. **Legal question for the lead, TO VERIFY.**
- **D4 Consent or legitimate use for each flow** (J-04; R-11, R-12). Options: legitimate use for core service flows and consent for optional ones / consent for everything / legitimate use for as much as the law allows. Default if the team has no preference: refer the question to the lead and counsel and record the ground per purpose in the register, because whether employer-sponsored insurance falls under Section 7(a) or 7(i) is a legal judgement. **Legal, TO VERIFY.**
- **D5 What counts as a compatible new use** (J-05; R-44, Task 12 R-30). Options: only uses named in the register / uses the person would reasonably expect, approved case by case / any use with fresh consent. Default if the team has no preference: only uses named in the register, with additions through the review in D16, because the sources say "compatible" without defining it and the Act wording on new purposes was not found.
- **D6 Reuse for analytics, AI training or product improvement** (J-06; R-38, R-47, Task 12 R-27). Options: not allowed / allowed only on de-identified data / allowed with separate consent. Default if the team has no preference: not allowed until the lead decides, because no Indian rule was read and every external processor is a further recipient.
- **D7 Reason for staff reveals and reports** (J-07; R-28, R-77; RBAC R-03, R-08). Options: none / free-text reason that is logged / a choice from the purpose list that is checked against the role. Default if the team has no preference: a choice from the purpose list, logged, because free text cannot be checked and no source requires a reason field.
- **D8 What withdrawal must stop** (J-08; R-09, R-16). Options: messages only / messages and optional sharing / all optional processing and sharing, with erasure under the delete control. Default if the team has no preference: all optional processing and sharing, with core service data governed by D4, because the Act says processing stops after withdrawal unless the law says otherwise.
- **D9 Where the check lives and what it does when it cannot decide** (J-09; R-53, RBAC R-46). Options: one shared check that fails closed / one shared check that fails open with an alert / a check inside each flow. Default if the team has no preference: one shared check that fails closed for optional uses and for any use that sends data outside the organisation, and fails open with an alert for core service flows, because the cost of an outage differs by flow and the sources prefer deny by default.
- **D10 Purpose tags on data** (J-10; R-30, R-36). Options: register and code constants only / tags stored with the data / both. Default if the team has no preference: register and code constants first, tags on the fields that leave the organisation, because tags are voluntary in the sources and costly to retrofit.
- **D11 Default for an unclassified flow or event** (J-11; Task 12 R-29, RBAC R-46). Options: block until classified / allow and alert / allow as today. Default if the team has no preference: block until classified, with a short written exception route (D17), because deny by default is the stated pattern.
- **D12 Form of consent and notice evidence** (J-12; R-10). Options: append-only rows for every state, including notice acceptance and its withdrawal / append-only for optional consents only. Default if the team has no preference: append-only for every state, because the fiduciary carries the proof and an overwritten state cannot show history.
- **D13 What forces new acceptance of a changed notice** (J-13; R-04). Options: any wording change / a version change only / a change of purpose only. Default if the team has no preference: a change of purpose, recipient or data, decided in the review in D16, because wording fixes should not re-prompt everyone. **Rules on re-notice TO VERIFY.**
- **D14 Essential versus consent-based messages** (J-14; R-11, R-34). Options: essential only for security and policy-critical messages / also for claim and enrolment status / none essential. Default if the team has no preference: essential only for security and policy-critical messages; status messages are consent-based unless the lead rules otherwise, because whether they fall under a legitimate use is a legal question. **Legal, TO VERIFY.**
- **D15 Processors and sub-processors** (J-15; R-14, R-40). Options: name each in the notice / name categories / contract only. Default if the team has no preference: name each in the register and the recipient list shown to the person, because the Act makes the fiduciary responsible and the person asks "who has my data". Rules on disclosure content TO VERIFY.
- **D16 Review of a new use** (R-27, R-44, R-66, R-76). Options: a purpose review as part of each release / a periodic review / only on request. Default if the team has no preference: a purpose review in every release that adds a new read, send, export or share of personal data, because function creep happens one release at a time.
- **D17 Exceptions** (no source). Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because an auditor will ask who allowed a use outside the register.
- **D18 Boundary with other controls** (J-16, J-17, J-18). Options: this control owns purpose rules and links to the field, role, log, erasure and correction controls, which keep their own numbers / each control keeps its own purpose rules. Also decide the prescribed period for a deemed end of purpose (use the Rules' period once read, otherwise an internal period) and the target ASVS level for the business-logic rows (L1 / L2 / L3). Default if the team has no preference: the first for the boundary, the Rules' period once read, and L2 for the level, because every rule should have one owner and most business-logic rows are L2.

## Rules

**Purpose register**
- Every kind of personal data MUST have at least one written purpose. (R-01, R-06, R-30, R-36; legal basis TO VERIFY)
- Each purpose MUST name the data it needs, the recipients, the legal ground and an owner. (R-04, R-06, R-11, R-12, R-26; see D1, D3, D4)
- Purpose names used in code, notices and consent screens MUST be the same identifiers. (R-30, R-36, R-41; see D2)
- A new use of existing data MUST go through the review in D16 before release. (R-27, R-44, R-66, R-76)

**Notice and consent**
- The notice shown with a consent request MUST state the data, the purpose and how to withdraw. (R-04; legal basis TO VERIFY)
- A consent MUST be recorded per purpose with the notice version, time, channel and outcome, and a recorded state MUST NEVER be overwritten. (R-10, R-32; see D12)
- A consent request MUST NEVER be bundled with a term that infringes the law. (R-07; legal basis TO VERIFY)
- Withdrawal MUST be as easy as giving consent. (R-09; legal basis TO VERIFY)
- A changed notice MUST trigger the action chosen in D13. (R-04, R-32)

**Checks in business flows**
- Every flow that reads, sends, exports or shares personal data MUST declare its purpose in the flow map. (R-30, R-51, R-74)
- The purpose check MUST run in the trusted server layer before the use, and the client MUST NEVER decide it. (R-53, R-09 of RBAC)
- The check MUST compare the flow's purpose with the purposes recorded for the data, the person and the role, and MUST refuse on a mismatch. (R-28, R-30, R-56)
- When the register, the consent data or the check cannot be read, the system MUST follow the decision in D9 and MUST raise an alert. (R-52; see D9)
- A flow or event with no purpose classification MUST follow the decision in D11. (Task 12 R-29; see D11)
- The order and state of a business flow MUST be enforced on the server. (R-55, R-70, R-74)
- Each flow's purpose check MUST be covered by tests that show allowed and refused cases. (R-37, R-73, R-74)

**Messaging**
- Each message type MUST be classified as essential or consent-based, and no message type MAY be sent unclassified. (R-34; see D11, D14)
- A consent-based message MUST NEVER be sent without a current grant for that category and channel. (R-09, R-34)
- Any generic or untyped send route MUST apply the same classification and checks, or MUST be removed or limited to named callers. (R-79, R-56)
- Copies of messages to other recipients MUST have a documented purpose and MUST be disclosed to the person. (R-04, R-14)

**Reports, exports and reveal**
- Every report, export and reveal route MUST be tied to a purpose and a permitted role. (R-28, R-29, R-51; RBAC R-05)
- A report or reveal MUST follow the reason rule chosen in D7. (R-77; see D7)
- Bulk use of personal data MUST be limited, logged and reviewable. (R-60, R-63, R-65, R-71, R-84, R-21)

**Integrations, partners and AI**
- Only the fields a partner's purpose needs MUST be sent to that partner. (R-06, R-33; Task 12 R-17, R-39)
- Each processor and sub-processor MUST be listed with its purpose and be under a contract. (R-14, R-40; see D15; legal basis TO VERIFY)
- Personal data MUST NEVER be sent to an AI or analytics service unless its purpose and processor are in the register. (R-38, R-47, R-82; see D6)
- The recipient list shown to a person MUST be generated from the same register that the code uses. (R-41, R-04)

**Roles and tenants**
- A role MUST reach personal data only for the purposes of that role's work. (R-28, R-29; RBAC R-26)
- Cross-tenant or cross-company access MUST be limited to documented servicing purposes and MUST be logged. (R-59; RBAC R-12; see D7)
- A caller-supplied identifier MUST NEVER replace the identity taken from the session. (R-80; RBAC R-61)

**Withdrawal and end of purpose**
- When consent is withdrawn, the processing named in D8 MUST stop in every flow that uses it, including at processors. (R-09, R-32; legal basis TO VERIFY)
- When a purpose ends, the data held for it MUST be erased or archived under the erasure control. (R-16, R-17; legal basis TO VERIFY; see Control 17)

**Logging and evidence**
- Every refusal by the purpose check and every override MUST be logged with the flow, the purpose, the actor and the time, with no personal data in the log. (R-21, R-23, R-71)
- These logs MUST be kept at least one year and at least 180 days within India. (R-23, R-25)
- A change to the register, to a consent state or to a flow's purpose mapping MUST be audited. (R-10, R-30)
- Log times MUST come from synchronised clocks. (R-24)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks; where personal data is stored and which fields; every place consent, notice or purpose is recorded today and in what form; every flow that sends messages (channels, providers, generic send routes, copy recipients); every report, export and bulk download; every integration, partner payload and AI or analytics call; every role that can see personal data and how roles are enforced; what happens today when a person withdraws consent; where logs are written and for how long. Resolve each binding name in `.dpdp-kit/project-bindings.md` to a real file or service, and ask the user each question under "Decide before building" that is still open. Do not guess.
2. Build the **inventory**: every kind of personal data, every flow that uses it, every recipient and every processor, in a table (data, flow, recipient, purpose guess, legal ground guess). Mark each row confirmed or not by the owner.
3. Write the **purpose register** in `purposeRegister` following D1, D2, D3 and D4, with an owner for each purpose and a review date.
4. Build `flowPurposeMap`: for each flow, the purpose it serves, the data it may read, and the recipients it may send to. Use D10 to decide whether tags also go on the data.
5. Build `purposeCheck` in the trusted server layer: it takes the flow, the person, the role and the recipient, reads the register and `consentStore`, and answers allow or refuse. Apply D9 for failure and D11 for unclassified flows.
6. Build `consentStore` and `noticeRegistry` as append-only records following D12 and D13: per purpose, notice version, time, channel, outcome, withdrawal.
7. Build `messageClassifier`: every message type is essential or consent-based (D14); put every send route, including generic ones, behind it (or retire the generic route).
8. Put the check in front of every report, export, reveal, partner payload and AI or analytics call; add `reasonRecorder` following D7; limit partner payloads to mapped fields.
9. Build `withdrawalPropagator` following D8: on withdrawal, update the state, stop the dependent flows, notify processors and queue erasure through the erasure control.
10. Generate the recipient list and the notice purpose text from `purposeRegister` and `recipientRegistry` (D15), so the screens, the downloads and the code agree.
11. Add the review step from D16 to the release process and keep exceptions under D17.
12. Send refusals, overrides and register changes to `eventLogger` without personal data; wire alerts to `alertSink`; set retention as in the logs controls.
13. Turn each line under "Verify" into an automated or manual test, including the negative and edge tests.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D18 and a list of rules marked "pending decision" or "legal basis TO VERIFY". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// Every flow declares its purpose. The register and flow map are the single source.
const flowMap = {
  "send-enrolment-reminder": { purpose: "enrolment", recipients: ["person"], kind: "consent" },
  "send-login-code":         { purpose: "security",  recipients: ["person"], kind: "essential" },
  "claim-to-partner":        { purpose: "claims",    recipients: ["partnerA"], fields: ["claimNo", "policyNo"] },
};

// One shared check in the trusted server layer.
async function checkPurpose(flowId: string, person: PersonRef, actor: Actor): Promise<void> {
  const flow = flowMap[flowId];
  if (!flow) return refuse("unclassified-flow", flowId);                       // D11: block until classified

  const purpose = await register.get(flow.purpose);                             // purposeRegister
  if (!purpose || !purpose.allowedRoles.includes(actor.role)) return refuse("role-not-allowed", flowId);

  if (flow.kind === "consent") {
    const state = await consentStore.latest(person.id, purpose.id);             // append-only rows
    if (state?.outcome !== "granted") return refuse("no-current-consent", flowId);
  }
  if (flow.fields) assertOnlyMappedFields(flowId, flow.fields);                 // partner gets only what its purpose needs
}

function refuse(reason: string, flowId: string): never {
  eventLogger.write({ type: "purpose-refusal", flowId, reason });               // no personal data in the log
  throw new Forbidden("This use is not permitted");
}

// A failure to read the register or consent data follows D9 and always alerts.
try { await checkPurpose(flowId, person, actor); }
catch (e) {
  if (isLookupFailure(e)) { alertSink.raise("purpose-check-unavailable"); if (failClosed(flowId)) throw new ServiceBusy(); }
  else throw e;
}

// Withdrawal reaches every dependent flow, including processors.
async function withdraw(person: PersonRef, purposeId: string) {
  await consentStore.append({ personId: person.id, purposeId, outcome: "withdrawn", noticeVersion: current(), at: clock.now() });
  await withdrawalPropagator.stopFlows(person.id, purposeId);                   // D8
  await withdrawalPropagator.notifyProcessors(person.id, purposeId);
  await erasureQueue.schedule(person.id, purposeId);                            // erasure control
}
```

## Bad pattern

```typescript
// BAD: the purpose lives only in a policy page; no code reads it.
// (nothing in the codebase says why this data is read)

// BAD: a generic send route with no type, no classification and no consent check.
app.post("/send", (req, res) => mailer.send(req.body.to, req.body.subject, req.body.body)); // BAD: any caller, any content

// BAD: consent withdrawal only flips a flag that one sender reads.
person.marketingOptIn = false;                                                 // BAD: other flows, partners and exports ignore it

// BAD: the notice acceptance is overwritten, so history is lost.
person.noticeAcceptedAt = null; person.noticeVersion = null;                   // BAD: no proof of what was agreed

// BAD: the check fails open and says nothing.
try { return await consentStore.latest(id, purpose); } catch { return { outcome: "granted" }; } // BAD: silent allow

// BAD: a report runs whatever the URL names, for whoever calls it, with no reason.
const sql = await reports.find(req.params.name); return db.query(sql);         // BAD: no purpose, no role link

// BAD: the client decides whether a use is allowed.
if (req.body.consentChecked === true) { shareWithPartner(person); }            // BAD: the caller says so

// BAD: the whole record goes to a partner or an AI service because the schema allows it.
partner.send(person);                                                          // BAD: not limited to the fields its purpose needs
ai.summarise(JSON.stringify(person));                                          // BAD: personal data to an unregistered processor

// BAD: the person is told one list of recipients while the code uses another.
const shownRecipients = ["insurer", "partnerA"];                               // BAD: hand-written list that drifts from the code
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never run against production.

- [ ] Every kind of personal data in the inventory has a written purpose in the register. (positive)
- [ ] Each register entry names data, recipients, legal ground and owner. (positive)
- [ ] The identifier of a purpose in a notice, a consent screen and a code check is the same string. (positive)
- [ ] A flow that is not in the flow map is refused, or flagged by the build, according to D11. (negative)
- [ ] A flow whose purpose does not match the data it reads is refused, and the refusal is logged. (negative)
- [ ] A role that is not allowed for a purpose is refused for a flow of that purpose. (negative)
- [ ] The check cannot be skipped by a request field set by the client, such as a "consent given" flag. (negative)
- [ ] With the register or consent store unavailable, the flow follows the decision in D9 and an alert fires. (negative)
- [ ] A step called out of order (for example the last step of a flow first) is refused. (negative, edge)
- [ ] A consent-based message is not sent to a person who has not granted consent for that category and channel. (negative)
- [ ] After withdrawal, the consent-based message stops, and a second send attempt in the same minute is also refused. (negative, edge)
- [ ] An essential message (security) is still sent after withdrawal of optional consents. (positive, edge)
- [ ] A message type that is not classified is not sent. (negative)
- [ ] A call to any generic send route from an unlisted caller is refused. (negative)
- [ ] A copy recipient on a message is listed in the register with a purpose and appears in the person's recipient list. (positive)
- [ ] Withdrawing a consent stops every flow named in D8, including partner and export flows. (negative)
- [ ] A processor receives a withdrawal notice for the person, and the notice is logged. (positive)
- [ ] After a purpose ends or consent is withdrawn, the data for that purpose is erased or queued for erasure under the erasure control. (positive)
- [ ] A consent record is never updated or deleted by the application; a new row is added for each change. (negative)
- [ ] A notice acceptance and its later withdrawal both appear as separate records with version and time. (positive)
- [ ] A changed notice triggers the action chosen in D13 for a change of purpose, and does not for a spelling fix. (positive, edge)
- [ ] A report or reveal requested without a valid reason (when D7 requires one) is refused. (negative)
- [ ] A report or export requested by a role that has no purpose for it is refused. (negative)
- [ ] A cross-tenant access is allowed only for a documented servicing purpose and is logged. (negative, positive)
- [ ] A caller-supplied person or employee identifier different from the session identity is refused. (negative)
- [ ] A partner payload contains only the fields mapped for its purpose. (positive)
- [ ] A payload sent to an AI or analytics service contains no personal data unless the service is registered for that purpose. (negative)
- [ ] The recipient list downloaded by a person matches the register and the code's recipients. (positive)
- [ ] Every refusal and override is logged with flow, purpose, actor and time, and with no personal data. (positive)
- [ ] A change to the register, to a consent state or to a mapping creates an audit entry. (positive)
- [ ] Log retention is at least one year and at least 180 days in India; server clocks are synchronised. (positive)
- [ ] A new flow added in a test branch fails the release check until it has a purpose and a review record. (negative, edge)
- [ ] A person with no consent rows at all is treated as "no consent" for optional uses and is not treated as a legacy exception without a recorded decision. (edge)

## Evidence for audit

- The purpose register, with owner, legal ground and review date for each purpose, and its change history.
- The inventory table (data, flow, recipient, purpose, ground) and the flow map, generated or exported from the code.
- The recorded answers to D1 to D18 from `.dpdp-kit/project-bindings.md`, with who decided and when (including the legal answers for D3, D4 and D14).
- The compliance report from the last implementation step (rule, status, file).
- Test output for every "Verify" item, including the refusal and withdrawal tests, with secrets removed.
- A sample of consent and notice records for a test person showing grant, withdrawal and notice versions.
- A sample of refusal, override and register-change log lines (no personal data) and the alert rule with a recorded test alert.
- The list of recipients and processors with their contracts or contract references.
- The message classification table and the list of generic send routes with their status (removed or restricted).
- The release checklist showing the purpose review step, and the exceptions register if any (D17).
- The log retention setting and the clock synchronisation setting.
- Withdrawal test evidence from a processor (notice sent and acknowledged) and the erasure queue entry.