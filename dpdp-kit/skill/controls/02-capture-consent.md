# Control 02: Capture Consent Within the App (ask for a valid, purpose-specific yes inside the product and keep proof that cannot be quietly changed)

**DPDP:** Digital Personal Data Protection Act 2023, Section 5 (notice with each consent request), Section 6 (consent: elements, plain request, withdrawal, consent managers, burden of proof), Section 7 (certain legitimate uses), Section 9 (children and persons with a guardian), Section 8(5) with the Schedule (item 1) for security safeguards. DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 3 (notice content), Rule 4 and First Schedule (consent managers), Rule 6(1)(a) to (e), Rule 8(3), Rules 10 to 12 (children and guardians), Rule 14, and commencement under Rule 1. **Read status:** the rows for Section 8(5), Rule 6, Rule 8(3) and commencement were verified by Leela on 2026-11-27 (Auto Logout notes). The Act rows were read from a Gazette PDF on a secondary host (prsindia.org), and the Rules rows from a Gazette text on **dpdpa.com, which is not a government host**. **Leela is to verify all of them in a browser** against MeitY or IndiaCode. The Rules on re-notice, processors and sharing disclosure were not read (**TO VERIFY**).
**Type:** Feature
**Bindings:** `consentCapture`, `consentStore`, `noticeRegistry`, `purposeCatalog`, `evidenceRecorder`, `guardianCheck`, `proxyRecorder`, `consentGuard`, `eventLogger`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 01 Show Privacy Notice, 03 Allow Easy Consent Withdrawal, 04 Enforce Business Logic to Restrict Purpose, 05 Remove Unnecessary Fields, 07 Implement Role-Based Access, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 17 Enable Delete Pipeline, 18 Allow User Corrections (numbers as assigned by the lead)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building". A rule marked "legal basis TO VERIFY" depends on law that has not been confirmed in the official text.

**Plain statement:** no security standard read for this control (ASVS, OWASP cheat sheets, WSTG, CWE) contains a requirement for capturing, recording or withdrawing consent (R-69). The consent rules rest on the law (R-01 to R-27), NIST SP 800-53 PT-4 and PT-5, the NIST Privacy Framework and, as a comparator, the EDPB consent guidelines. The security standards supply the technical checks that make the record trustworthy (own-record access, server-side decision, flow order, logging and log integrity). Rules that map to ASVS do so by analogy.

## Requirement

What the law asks: Every request for consent is accompanied or preceded by a notice that states the data, the purpose, how to withdraw and exercise rights, and how to complain (Act s.5(1); Rule 3 asks for an itemised description of data and purposes). Consent must be free, specific, informed, unconditional and unambiguous, given by a clear affirmative action, for the specified purpose, and limited to the data necessary for it (s.6(1)). Any part of a consent that infringes the law is invalid (s.6(2)). The request is in clear plain language with the option of English or an Eighth Schedule language (s.5(3), s.6(3)). The person can withdraw as easily as they gave consent (s.6(4)). The fiduciary must be able to prove that notice was given and consent obtained (s.6(10)). For a child, or a person with a lawful guardian, verifiable consent of the parent or guardian is needed first (s.9(1); Rules 10, 11). Some processing needs no consent under the legitimate uses (s.7). It must also keep reasonable security safeguards, including access control and logs kept for one year (s.8(5), Rule 6(1)(b), (c), (e), Rule 8(3)). Legal basis for every sentence in this paragraph beyond s.8(5), Rule 6(1) and Rule 8(3): TO VERIFY.

What the control means in the app: Each optional use of personal data has its own consent item, unticked by default, with a plain label and a notice shown first. A "yes" is a deliberate action. Every decision is saved as a new, append-only record bound to the exact notice and wording the person saw, with time, channel, language and the actor. The server, not the browser, decides whether a consent exists. Records cannot be changed or deleted by the application, and any other change is detectable. Dependants, children, proxies and sharing with named recipients each follow a written rule. An auditor can pick any person, see what they were shown, what they answered and when, and prove the record is unaltered.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 16). The defaults are proposals, not decisions.

- **D1 Consent or legitimate use for each flow** (J-01; R-13). Options: consent for optional uses and legitimate use for the core service / consent for everything / legitimate use as widely as the law allows. Default if the team has no preference: refer the question to the lead and counsel and record the ground per purpose, because whether employer-sponsored insurance falls under Section 7(a) or 7(i) is a legal judgement. **Legal, TO VERIFY.**
- **D2 Status of acceptance of the general terms** (J-02; R-05, R-06, R-52). Options: a notice only, with consent items beside it / terms acceptance counts as consent for the core service / one combined acknowledgement. Default if the team has no preference: a notice only, with each optional use asked separately, because bundling weakens consent. **Legal.**
- **D3 Granularity of a consent item** (J-03; R-05, R-38, R-53). Options: per purpose / per purpose and channel / per data category. Default if the team has no preference: per purpose and channel, with the data it uses listed, because the Act asks for "specific" and the person's choice differs by channel.
- **D4 Dependants and children** (J-04; R-02, R-15, R-24, R-25, R-26). Options: the account holder consents for family members / each adult dependant consents and a guardian check applies to under-18s using the Rule 10 methods / no processing of a child's data until a guardian flow exists. Default if the team has no preference: each adult dependant consents and a guardian check applies to under-18s, with no child tracking or targeted advertising, because the Act and Rules treat children separately. **Legal, TO VERIFY.**
- **D5 Capture on behalf of another person** (J-05; R-11, R-64). Options: not allowed / allowed only for a recorded guardian or authorised person, marked as a proxy record / allowed for assisted channels with a recorded witness. Default if the team has no preference: allowed only for a recorded guardian or authorised person, marked as a proxy record, because a silent proxy yes is not the person's own act.
- **D6 Bundled declarations at enrolment** (J-06; R-06, R-53). Options: keep one tick / separate ticks for each statement (accuracy, payroll deduction, plan terms, data use), each recorded / keep contract declarations outside this control. Default if the team has no preference: separate ticks for each statement, each recorded with its text, because one tick over several statements cannot be specific. **Legal.**
- **D7 Minimum fields of the record** (J-07; R-23, R-55, R-63 to R-65). Options: subject, purpose, answer, time / plus notice version, wording reference, channel, language, actor, collection method / plus a receipt id and a hash. Default if the team has no preference: the second set plus a receipt id, because the fiduciary carries the proof and the extra fields are cheap at write time.
- **D8 Level of tamper evidence** (J-08; R-42, R-43, R-44, R-74, R-81). Options: append-only by code only / plus database rules that block update and delete / plus a hash chain or signed receipts / plus a copy in a separate store. Default if the team has no preference: database rules that block update and delete plus a hash chain, with a daily copy to a separate store, because code-only protection leaves tampering undetectable.
- **D9 Binding of notice and wording to the answer** (J-09; R-12, R-55). Options: version number / version plus publish date / version plus a stored copy or hash of the exact text shown. Default if the team has no preference: version plus a stored copy or hash of the text shown, because a version number alone cannot show a later edit.
- **D10 Retention of consent records** (J-10; R-14, R-23, R-29, R-31, R-55). Options: one year like logs / seven years like a consent manager / until the purpose ends plus a limitation period. Default if the team has no preference: until the purpose ends plus the period counsel sets, and never less than one year, because the Rules fix one year for logs and no source sets a period for consent records. **Legal, TO VERIFY.**
- **D11 Languages and the recorded language** (J-11; R-04, R-07, R-63). Options: English only / English plus a chosen list of Eighth Schedule languages / every Eighth Schedule language. Default if the team has no preference: English plus the languages of the workforce, with the language shown stored on every record, because the Act gives the person the option and the proof must show what was read.
- **D12 Consent for sharing with insurers, processors and partners** (J-12; R-18, R-34, R-35, R-36). Options: part of the main consent / per recipient inside the main consent / separate consent per recipient. Default if the team has no preference: per recipient inside the main consent, listing each recipient and the data it receives, because the person can ask who has the data. **Legal.**
- **D13 What forces new consent or acceptance** (J-13; R-39, R-46, R-55). Options: any wording change / a version change only / a change of purpose, data or recipient only; and a refresh interval. Default if the team has no preference: a change of purpose, data or recipient, decided in a documented review, with a refresh interval set by the lead, because spelling fixes should not re-prompt everyone. **Rules on re-notice TO VERIFY.**
- **D14 Meaning of "skip" or no answer** (J-14; R-05, R-58). Options: record a denial and do not ask again / record nothing and ask again later / record "not answered" and ask again after a set time. Default if the team has no preference: record "not answered" and ask again after a set time, because silence is not consent and a final "no" the person did not give misstates their choice.
- **D15 Refusing the general notice** (J-15; R-05, R-52). Options: refusal blocks access to the service / refusal blocks only optional features. Default if the team has no preference: refusal blocks only what depends on the data, with the reason shown, until counsel rules under D1 and D2, because unconditional consent is a legal element. **Legal.**
- **D16 Consent manager integration** (J-16; R-11, R-19, R-22). Options: none now / plan for it after Rule 4 commences / integrate. Default if the team has no preference: plan for it, keep records in a form that can be exported, and revisit when the Board publishes standards, because Rule 4 starts one year after publication.
- **D17 Evidence captured about the person's device** (J-17; R-55, R-63). Options: IP address and user agent / only time and session id / none. Default if the team has no preference: session id and time, with IP address kept only if the lead decides it adds proof, because proof should not collect more than needed.
- **D18 Channels besides the web screen** (J-18; R-56, R-63). Options: web only / add email or SMS link capture with the same record / staff-assisted capture with a recorded witness. Default if the team has no preference: web only until another channel is built with the same record and the same checks, because every channel must meet the same rules.
- **D19 Boundary with other controls and use of EU comparators** (J-19; R-61, R-62). Options: this control owns capture and the record, 01 the notice, 03 withdrawal, 04 use checks; EU rows informative only / each control keeps its own. Default if the team has no preference: the first, because every rule should have one owner and EU text was read from a non-official host.
- **D20 Existing users with no consent record** (J-20; R-04, R-55). Options: ask again at next login / ask only at the next change / treat as legacy and never ask. Default if the team has no preference: ask again at next login for optional uses, and treat the absence of a record as "no consent" until then, because an absent record proves nothing.
- **D21 Target ASVS level for the by-analogy rows** (J-21; R-70 to R-74). Options: L1 / L2 / L3. Default if the team has no preference: L2, because the logging and data protection rows are L2 and the access rows are L1.

## Rules

**Request and notice**
- A request for consent MUST be preceded or accompanied by a notice that states the data, the purpose, how to withdraw and how to complain. (R-03, R-21, R-41; legal basis TO VERIFY)
- The request and notice MUST be in clear plain language, with the languages chosen in D11. (R-04, R-07, R-37; see D11)
- The request MUST give a contact point for questions about the processing. (R-07, R-17; legal basis TO VERIFY)
- The consent screen MUST appear before the processing it covers starts. (R-37, R-39, R-54)

**Valid consent**
- Consent MUST be given by a clear affirmative action and MUST NEVER be assumed from silence, inactivity or continued use. (R-05, R-54, R-61)
- A consent box MUST NEVER be pre-ticked. (R-05, R-54, R-62)
- The "no" path MUST be as visible and as easy as the "yes" path. (R-54, R-58, R-59, R-60)
- Each consent item MUST cover one purpose and only the data that purpose needs, at the granularity chosen in D3. (R-05, R-38, R-53; see D3)
- Consent for an optional purpose MUST NEVER be a condition of using the service. (R-05, R-52; legal basis TO VERIFY; see D2, D15)
- A consent request MUST NEVER be bundled with a term that infringes the law. (R-06, R-52; legal basis TO VERIFY)
- Statements of different kinds (accuracy, payroll deduction, plan terms, data use) MUST be separate items. (R-06, R-53; see D6)
- "Skip" and "no answer" MUST be handled as chosen in D14 and MUST NEVER be stored as a "granted". (R-05, R-58; see D14)

**Record and proof**
- Every consent decision (granted, denied, withdrawn, not answered) MUST be stored as a new record. (R-12, R-55, R-66)
- A stored record MUST NEVER be updated or deleted by the application. (R-12, R-42, R-55)
- A record MUST hold the person, the purpose, the answer, the time, the channel and the language shown, with the further fields chosen in D7. (R-55, R-63, R-64, R-65; see D7)
- A record MUST be bound to the notice and wording the person saw, as chosen in D9. (R-12, R-55; see D9)
- A record MUST show who captured it, and a capture on behalf of another person MUST be marked as such. (R-44, R-64; see D5)
- The server MUST decide whether a consent exists, and the client MUST NEVER supply that value or the notice version. (R-71, R-79)
- A person MUST read and change only their own consent records. (R-70, R-83)
- Records MUST be protected by the measure chosen in D8, and an alteration or removal MUST raise an alert. (R-42, R-43, R-81; see D8)
- Records MUST be kept for the period chosen in D10 and not shorter than the logs they relate to. (R-29, R-31, R-45; legal basis TO VERIFY; see D10)
- A save of several consents MUST be all-or-nothing. (R-72)
- The consent step MUST NOT be skippable by calling a later step directly. (R-72, R-86)

**Special cases**
- Before processing a child's data the system MUST obtain verifiable consent of a parent or lawful guardian by the method chosen in D4. (R-15, R-24, R-57; legal basis TO VERIFY; see D4)
- The system MUST NEVER track, monitor the behaviour of or target advertising at a child. (R-15; legal basis TO VERIFY)
- Data of a person with a lawful guardian MUST follow the guardian check chosen in D4. (R-02, R-25; legal basis TO VERIFY)
- Consent for sharing MUST name each recipient and the data it receives. (R-18, R-34, R-35, R-36, R-65; see D12)
- Consent captured through any other channel MUST produce the same record as the screen. (R-56, R-63; see D18)

**Change and refresh**
- A change of purpose, data or recipient MUST trigger new consent as decided in D13. (R-39, R-46, R-55; see D13)
- A person with no consent record MUST be treated as "no consent" for optional uses and handled as chosen in D20. (R-04, R-55; see D20)

**Usability**
- Each consent option MUST have a label that names its purpose and MUST work by keyboard and assistive technology. (R-87)
- A consent control MUST expose its state to assistive technology, and a change MUST be confirmed to the person. (R-87, R-88, R-60)

**Logging and evidence**
- Creating a consent record, and any attempt to read another person's records or to alter a record, MUST be logged without personal data in the log. (R-74, R-76, R-29)
- Consent logs MUST be kept at least one year and at least 180 days within India. (R-31, R-33)
- Log times MUST come from synchronised clocks. (R-32)
- A consent log entry MUST NEVER contain contact details or message content. (R-74, R-76)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks; every screen or step that asks for consent or acceptance today and what each stores; the shape of any consent record (fields, whether rows are updated or only added, what stops a change in the database); how the notice and consent wording is stored and versioned; how the server learns whether a consent exists; how dependants, children, proxies and staff-assisted flows are handled; every channel that could capture consent; where consent is checked before processing; where logs are written and for how long. Resolve each binding name in `.dpdp-kit/project-bindings.md` to a real file or service, and ask the user each question under "Decide before building" that is still open. Do not guess.
2. Build the **inventory**: every point where personal data is collected, the purpose it serves, the ground (consent or listed use) and the screen or channel that captures consent, in a table. Mark each row confirmed or not by the owner.
3. Write the purpose and consent item list in `purposeCatalog` following D1 to D3, with the exact label text and an owner for each item (shared with control 04).
4. Build `noticeRegistry`: each notice and consent wording stored as an immutable version following D9, with publish date and language (D11).
5. Build `consentStore` as an append-only store following D7, D8 and D10: one row per decision, with the database blocking update and delete, plus the tamper-evidence measure chosen in D8.
6. Build `evidenceRecorder` so the server fills time, channel, language shown, notice reference and actor itself (D17), and rejects any client-supplied value for them.
7. Build `consentCapture` (screens): unticked options, equal "yes" and "no" paths, plain labels, notice first, keyboard and assistive technology support, handling of "skip" as in D14; capture each statement of a declaration as its own item (D6).
8. Build `guardianCheck` and `proxyRecorder` following D4 and D5; refuse capture for a child or a person with a guardian until the check passes, and mark proxy records.
9. Build `consentGuard`: a server-side check, used by control 04, that reads the latest record per person and item and answers granted, denied or unknown, failing closed for optional uses.
10. Add the re-consent trigger from D13 and the handling of existing users from D20.
11. Send consent creation, access attempts and alteration alerts to `eventLogger` and `alertSink` without personal data; set retention as in the logs controls (D10).
12. Turn each line under "Verify" into an automated or manual test, including the negative and edge tests.
13. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D21 and a list of rules marked "pending decision" or "legal basis TO VERIFY". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// The server builds the evidence. The client sends only the item ids and the answers.
async function captureConsent(session: Session, choices: { itemId: string; answer: "granted" | "denied" }[]) {
  const person = session.personId;                                   // identity from the session, never the body
  const notice = await noticeRegistry.current(session.language);     // exact version the screen showed
  if (!session.shownNoticeVersion || session.shownNoticeVersion !== notice.version) {
    throw new Conflict("notice changed, show the current notice first");
  }
  const items = await purposeCatalog.activeItems();
  for (const c of choices) if (!items.has(c.itemId)) throw new BadRequest("unknown consent item");

  await db.transaction(async (tx) => {                               // all or nothing
    for (const c of choices) {
      await consentStore.append(tx, {                                // append-only; no update, no delete
        personId: person,
        itemId: c.itemId,
        answer: c.answer,                                            // "granted" only from an explicit action
        noticeVersion: notice.version,
        noticeHash: notice.hash,                                     // proof of the exact text shown
        language: session.language,                                  // what the person actually saw
        channel: session.channel,
        capturedBy: session.proxyFor ? { proxy: session.actorId, for: person } : { self: person },
        at: clockSource.now(),
      });
    }
  });
  eventLogger.write({ type: "consent-recorded", itemIds: choices.map((c) => c.itemId) });  // no personal data in the log
}

// The decision is read on the server from the latest record, and fails closed.
async function hasConsent(personId: string, itemId: string): Promise<boolean> {
  try {
    const latest = await consentStore.latest(personId, itemId);
    return latest?.answer === "granted";                             // no record means no consent
  } catch {
    alertSink.raise("consent-store-unavailable");
    return false;
  }
}
```

## Bad pattern

```typescript
// BAD: the browser says consent was given, and the server believes it.
if (req.body.consented === true) { process(person); }                // BAD: client-supplied decision

// BAD: a pre-ticked box and one combined statement.
<input type="checkbox" checked /> I agree to the terms, to salary deduction and to share my data   // BAD: pre-ticked and bundled

// BAD: only a flag, no version, wording, time or language.
person.consentGiven = true;                                          // BAD: no proof of what was shown

// BAD: the old answer is overwritten, so history is lost.
await db.update("consent", { personId }, { answer: "withdrawn", version: null, at: null });   // BAD: erases the earlier acceptance

// BAD: "skip" is stored as a final no and the person is never asked again.
for (const item of pending) await store.insert({ personId, item, answer: "denied" });   // BAD: a choice the person did not make

// BAD: the version comes from the browser and is never compared with the published one.
person.noticeVersion = req.body.version;                             // BAD: any number is accepted, or none

// BAD: language and channel left to database defaults.
await db.insert("consent", { personId, itemId, answer });            // BAD: records "en" and "web" whatever the person saw

// BAD: a dialog that closes even when the save failed.
try { await api.accept(); } catch (e) { console.error(e); } finally { closeDialog(); }   // BAD: the person thinks it was recorded

// BAD: staff tick the box for the employee with nothing recorded.
await consentStore.append({ personId: employeeId, itemId, answer: "granted" });   // BAD: no actor, no proxy mark
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never run against production.

- [ ] A new test person sees the notice before any consent item, and cannot reach the items first. (positive)
- [ ] Every consent box starts unticked, and the "no" action is as easy to reach as the "yes". (positive)
- [ ] An item is stored only after a deliberate action; closing the screen, scrolling or carrying on stores nothing as granted. (negative)
- [ ] Each item names one purpose and lists the data it uses. (positive)
- [ ] Refusing an optional item does not block the core service, or the block follows the decision in D15 and the reason is shown. (negative)
- [ ] Each statement of an enrolment declaration is a separate item with its own record. (positive)
- [ ] Saving several items stores all of them or none, including when one item is invalid. (negative, edge)
- [ ] A request with a made-up item id, a missing notice version or a different version is refused and nothing is stored. (negative)
- [ ] A request that supplies its own time, language, channel or person id is ignored or refused; the stored values come from the server. (negative)
- [ ] A person cannot read or change another person's consent records by changing an identifier. (negative)
- [ ] The consent step cannot be skipped by calling a later step of the flow directly. (negative, edge)
- [ ] Every decision, including withdrawn and not answered, creates a new record; no existing record changes. (positive)
- [ ] An UPDATE or DELETE on the consent store, tried directly with a test database user, is blocked or detected and raises an alert. (negative)
- [ ] The hash chain or other measure chosen in D8 verifies on an untouched sample and fails on an altered sample. (positive, negative)
- [ ] A record shows the notice version and a copy or hash of the wording; editing the wording later does not change what an old record shows. (positive, edge)
- [ ] The language stored matches the language shown, for at least two languages. (positive)
- [ ] "Skip" is handled as chosen in D14 and never appears as granted. (negative)
- [ ] A changed purpose, data or recipient makes the next login show the new request, and a spelling fix does not. (positive, edge)
- [ ] A person with no consent record is treated as "no consent" by `consentGuard` for an optional use. (negative, edge)
- [ ] With `consentStore` unavailable, `consentGuard` refuses the optional use and an alert fires. (negative)
- [ ] A dependant under 18 cannot be added to optional processing until the guardian check passes. (negative)
- [ ] A capture made by a proxy is stored with the proxy and the person marked, and a proxy without authority is refused. (negative, positive)
- [ ] A consent for sharing lists the recipient and the data, and the recipient list the person can download matches it. (positive)
- [ ] Capture through any additional channel creates the same fields as the screen. (positive)
- [ ] Each consent option has a visible label, works by keyboard only, and exposes its on/off state to a screen reader. (positive)
- [ ] A failed save keeps the screen open and shows an error; it never shows success. (negative, edge)
- [ ] Creating a record, a read of another person's records and an alteration attempt each produce a log line with no contact details or message content. (positive)
- [ ] Consent log retention is at least one year and at least 180 days in India; server clocks are synchronised. (positive)

## Evidence for audit

- The inventory table (data collection point, purpose, ground, capture screen or channel) and the purpose and consent item list with owners.
- The recorded answers to D1 to D21 from `.dpdp-kit/project-bindings.md`, with who decided and when (including the legal answers for D1, D2, D4, D6, D10, D12 and D15).
- Screenshots of the notice and of each consent screen in every language offered, showing unticked boxes and the "no" path, plus the stored notice versions or hashes.
- The consent record schema, the database rule or privilege setting that blocks update and delete, and the description of the tamper-evidence measure from D8.
- A sample of records for a test person showing grant, denial, not answered and later change, with notice version, hash, language, channel and actor.
- Output of the integrity check (hash chain or equivalent) on an untouched sample and a deliberately altered sample.
- The guardian check procedure and a test record for a child, and the proxy rule with a sample proxy record.
- The compliance report from the last implementation step (rule, status, file).
- Test output for every "Verify" item, including the refused cases and the alert test, with secrets removed.
- Sample consent log lines (no personal data) and the alert rule with a recorded test alert.
- The retention setting for consent records and logs, and the clock synchronisation setting.
- The list of recipients shown to the person and the sharing consent items they map to.
- Accessibility test notes (keyboard-only run, screen reader output) for the consent screens.