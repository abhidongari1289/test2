# Control 01: Show Privacy Notice with Purpose, Retention, Rights (tell people what data is used, why, for how long and what they can do, before or when it is collected)

**DPDP:** Digital Personal Data Protection Act 2023, Section 5(1) (notice with a consent request: data, purpose, how to withdraw and use rights, how to complain to the Board), Section 5(2) (notice for earlier consents), Section 5(3) (English or an Eighth Schedule language), Section 6(3) to 6(5) and 6(10) (plain language, contact, withdrawal, proof), Section 8(7) to 8(10) (erasure, published contact, grievance mechanism), Sections 11 to 14 (information, correction and erasure, grievance, nominate), and Section 8(5) with the Schedule (item 1) for security safeguards. DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), 6(1)(c), 6(1)(e), Rule 8(3). **Read status:** the rows for Section 8(5), Rule 6 and Rule 8(3) were verified by Leela on 2026-11-27 (Auto Logout notes). The Act rows for Sections 5, 6, 8 and 11 to 15 were read from a Gazette PDF on a secondary host (prsindia.org) and **Leela is to verify them in a browser**. **Rule 3 (notice), the Rules on rights requests, the period under Section 8(8) and the commencement of the notice rule were not opened (TO VERIFY). No commencement date is stated here.**
**Type:** Feature
**Bindings:** `noticeStore`, `noticeRenderer`, `languageCatalog`, `retentionSchedule`, `contactDirectory`, `recipientRegistry`, `acceptanceStore`, `noticeEditorRole`, `summaryLayer`, `eventLogger`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 02 Capture Consent Within the App, 03 Allow Easy Consent Withdrawal, 04 Enforce Business Logic to Restrict Purpose, 05 Remove Unnecessary Fields, 07 Implement Role-Based Access, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 17 Enable Delete Pipeline, 18 Allow User Corrections (numbers as assigned by the lead)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building". A rule marked "legal basis TO VERIFY" depends on law that has not been confirmed in the official text.

**Plain statement:** no security standard read for this control (ASVS V14, WSTG, CWE) has a requirement to show a privacy notice (R-52, R-54, R-56 to R-58). The content rests on the law (R-01 to R-16), NIST SP 800-53 PT-5 and PM-20, the NIST Privacy Framework and the OECD principles; layout and accessibility rest on WCAG 2.2. The Act text read does **not** itself list a retention period among the notice items (R-16); showing retention is a design choice supported by the erasure duty and by comparators, and it is a decision below (D2).

## Requirement

What the law asks: Every request for consent is accompanied or preceded by a notice that states the personal data and the purpose of processing, how the person can withdraw consent and use the grievance right, and how to complain to the Board (Act s.5(1)). The consent request is in clear and plain language, offers English or an Eighth Schedule language, and gives contact details of the person who answers questions about the person's rights (s.5(3), s.6(3)). The fiduciary publishes business contact information and runs a grievance mechanism (s.8(9), s.8(10)). The person has the rights to information about data and recipients, correction and erasure, grievance and to nominate someone (ss.11 to 14). Withdrawal is as easy as giving consent (s.6(4)). The fiduciary must be able to prove notice and consent (s.6(10)). Data is erased when consent is withdrawn or the purpose is no longer served, unless a law requires keeping it (s.8(7), s.8(8)). The manner and content of the notice are "as prescribed" in the Rules (Rule 3, not read). The security safeguards cover who may change notice text and the logs that show it (s.8(5), Rule 6(1)(b), (c), (e), Rule 8(3)). Legal basis for every sentence in this paragraph beyond s.8(5), Rule 6 and Rule 8(3): TO VERIFY.

What the control means in the app: A person sees a notice with or before every point where their data is asked for, in a language and form they can read and operate. It says what data, which purposes, who receives it, how long it is kept or what decides that, which rights exist and where each one can be used, who to contact, and how to complain. Every notice has a version and a date, comes from one source, and each acceptance is recorded without overwriting. The notice never promises a right or a recipient list that the system does not implement. An auditor can pick any collection point, see the notice shown there, and find the version a person accepted.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 15). The defaults are proposals, not decisions.

- **D1 Shape of the notice** (J-01; R-01, R-43). Options: one notice for the whole service / a short summary layer plus a full notice, with the summary naming each purpose / a separate notice per purpose. Default if the team has no preference: a short summary layer at the point of collection plus one full notice with a section per purpose, because the Act asks for the purpose to be stated and layers avoid a wall of text.
- **D2 Retention in the notice** (J-02, J-13; R-08, R-16, R-35, R-40). Options: state a period per data category / state the rule that decides the period (for example "until the policy ends plus the legally required time") / do not state retention. Default if the team has no preference: state the rule that decides the period for every data category and the period where one is fixed, because the Act text read does not require it but the erasure duty and the Privacy Framework point to it. **Whether the Rules require it: TO VERIFY. The periods themselves are a business and legal choice.**
- **D3 Languages** (J-03; R-04, R-60). Options: English only / English plus the languages the audience uses / English plus every Eighth Schedule language. Default if the team has no preference: English plus the languages the audience is known to use, with the list reviewed yearly, because the Act gives a language option and the official list was not opened. **Legal, TO VERIFY.**
- **D4 When the notice is shown** (J-04, J-14; R-02, R-03, R-27, R-28). Options: before any data is entered, including login / at the first protected page after login / just before each collection step, plus a link from every page. Default if the team has no preference: before any data is entered where the person can enter it, and a short layer before each later collection step, because the Act says "accompanied or preceded". **Timing in the Rules TO VERIFY.**
- **D5 Audiences** (J-05; R-01, R-41). Options: end users only / end users and staff who sign in / end users, staff and people whose data an employer or HR user enters. Default if the team has no preference: all three, with a version of the notice written for the person whose data is entered by someone else, because those people are also persons whose data is processed. **Rules on indirect collection TO VERIFY.**
- **D6 What brings a changed notice back** (J-06; R-03, R-31, R-44). Options: any change / a change in purpose, recipient, retention or rights only / a version bump chosen by the owner. Default if the team has no preference: a change in purpose, recipient, data, retention or rights, decided in a review with a written reason, because wording fixes should not ask everyone again. **Rules on re-notice TO VERIFY.**
- **D7 Ground for a mandatory acceptance step** (J-07; R-06, R-07; Task 15 R-06, R-11, R-12). Options: acceptance is a record that the notice was shown and is not itself consent / acceptance is the consent for core service uses / no mandatory step, only a notice. Default if the team has no preference: record that the notice was shown and accepted as an acknowledgement, and keep consent (control 02) for each consent-based purpose, because whether "accept or leave" is lawful is a legal question. **Legal, TO VERIFY.**
- **D8 Named contact and response time** (J-08; R-05, R-09, R-13, R-18). Options: the officer by role and a shared mailbox / a named person / a web form. Response time: the Rules' period once read, otherwise an internal period. Default if the team has no preference: a role-based contact with a shared mailbox and a form, and an internal response time that is no longer than the Rules' period once read, because a named person changes and a form gives a ticket number.
- **D9 Acceptance record** (J-09; R-07, R-22, R-34). Options: latest state only / append-only history for every acceptance and withdrawal / append-only plus the notice text snapshot. Default if the team has no preference: append-only history with notice version, time and channel, plus the text of each version kept, because the fiduciary carries the proof. **Whether it is a "log of processing" under Rule 8(3) and how long to keep it: TO VERIFY.**
- **D10 One official text** (J-10; R-31, R-32). Options: the in-app text is official and the web page links to it / the web page is official and the app shows the same text / two texts kept in step by a process. Default if the team has no preference: one stored text that both the app and the public page read, because two copies drift.
- **D11 Reading level** (J-11; R-05, R-46). Options: no target / a stated target and a test / a simpler version on request. Default if the team has no preference: a stated target and a review by someone outside the legal team, because no source gives a number.
- **D12 Reading gate** (J-12; R-50, R-51). Options: no gate, accept at any time / a gate that needs scrolling to the end / a gate that needs an explicit "I have read it" control that works by keyboard. Default if the team has no preference: no scroll gate; offer the accept control with the summary and the link, because no source asks for scroll tracking and a gate can block assistive tools.
- **D13 Event-based retention wording** (J-13; R-08, R-35). Options: a table by data category / one sentence per purpose / a link to the retention schedule. Default if the team has no preference: a table by data category in plain words with the event that starts the period, because event-based rules need an example.
- **D14 Notice for people who agreed before** (J-14; R-03). Options: show to everyone at next sign-in / show at the next collection step / show on a schedule. Default if the team has no preference: show at next sign-in with a clear "this notice is new" message, because the Act says as soon as reasonably practicable. **Timing TO VERIFY.**
- **D15 How much of the recipient list appears** (J-15; R-11, R-23). Options: categories in the notice and names on request / names in the notice / a live list inside the account. Default if the team has no preference: categories and names of the main recipients in the notice, and a live list inside the account generated from the recipient registry, because the right to information is on request and the list must not drift. **Content rules TO VERIFY.**
- **D16 Boundary with other controls** (J-16). Options: this control owns the notice text, timing, form, versions and acceptance record, and links to consent capture (02), withdrawal (03), purpose (04), erasure (17) and correction (18) / each control keeps its own notice text. Default if the team has no preference: the first, because every rule should have one owner.

## Rules

**Content**
- The notice MUST state the personal data and the purpose for each purpose. (R-01, R-27, R-36; legal basis TO VERIFY; see D1)
- The notice MUST say how to withdraw consent, how to use each right and how to complain to the Board. (R-01, R-06; legal basis TO VERIFY)
- The notice MUST name a contact that answers questions about the person's rights, and a way to reach it. (R-05, R-09, R-30; see D8)
- The notice MUST state how long data is kept or the rule that decides it, following D2. (R-08, R-35, R-40; legal basis TO VERIFY)
- The notice MUST list the rights available and say where each one can be used: information, correction, erasure, grievance, nominate. (R-11 to R-14, R-37; legal basis TO VERIFY)
- The notice MUST list the recipients and processors, or say where the person can see the list, following D15. (R-11, R-33, R-34)
- The notice MUST say whether giving each item is required and what happens if the person declines. (R-29)
- The notice MUST NEVER claim a right, a recipient list or a retention rule that the system does not implement. (R-33, R-53)
- Retention periods shown MUST come from `retentionSchedule`, not from hand-written text. (R-35; see D2, D13)

**Timing and reach**
- A notice MUST be shown with or before every consent request. (R-01, R-02; legal basis TO VERIFY; see D4)
- A short summary layer MUST appear at each point where personal data is collected, with a link to the full notice. (R-28, R-43; see D1)
- The notice MUST be reachable from every entry point and from every page that collects personal data. (R-30, R-31)
- Staff and other signed-in users MUST be covered as decided in D5. (R-01, R-41; see D5)
- People who agreed before the notice existed MUST be shown it as decided in D14. (R-03; legal basis TO VERIFY)

**Form**
- The notice MUST be in plain language. (R-05, R-39; see D11)
- The notice MUST be offered in the languages decided in D3, and the person MUST be able to choose. (R-04, R-44; legal basis TO VERIFY)
- The language of each part MUST be set so assistive tools read it correctly. (R-45)
- Every link in or to the notice MUST say what it does. (R-47)
- The notice MUST be fully operable by keyboard, including reading all of it and accepting. (R-50)
- The notice MUST resize to 200 percent without loss of content or function. (R-48)
- Notice regions, controls and errors MUST expose a name and role to assistive tools. (R-49, R-51)
- A reading gate, if any, MUST work without a pointer and MUST NOT block a person who uses assistive tools. (R-50, R-51; see D12)

**Version and record**
- Each published notice MUST have a version and a date, and the date MUST show on the notice. (R-07, R-31)
- A notice text MUST come from one stored source that every screen and public page reads. (R-31, R-32; see D10)
- Each acceptance MUST be recorded with notice version, time, channel and outcome, and a recorded acceptance MUST NEVER be overwritten. (R-07, R-22, R-34; see D9)
- Withdrawal of an acceptance MUST add a record and MUST NEVER remove the earlier one. (R-07, R-34; see D9)
- A notice that cannot be loaded MUST NEVER be recorded as shown or accepted. (R-07)
- A change that meets the trigger in D6 MUST ask again, and the screen MUST say what changed. (R-03, R-31, R-44; legal basis TO VERIFY)
- A mandatory acceptance step MUST NEVER be the only consent record where consent is the ground. (R-06, R-07; legal basis TO VERIFY; see D7)

**Ownership and security**
- Only the roles in `noticeEditorRole` MUST be able to edit or publish a notice. (R-20, R-21, R-32)
- Each edit and each publish MUST be logged with who, when and which version, and with no personal data. (R-21, R-22)
- Notice text MUST be sanitised before display and MUST NEVER carry scripts. (R-52; see SQLi/XSS control 10)
- A notice MUST NEVER contain a real person's data, a secret or an internal address. (R-20)

**Boundary**
- Capture of consent MUST follow control 02, withdrawal MUST follow control 03, and purpose checks MUST follow control 04; this control MUST NOT duplicate them. (see D16)
- Erasure and correction promises in the notice MUST match controls 17 and 18. (R-08, R-12)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks; every place a notice is shown today and in what form (screens, footers, emails, forms, mobile); where the notice text is stored and who can edit it; whether it is versioned and how an acceptance is stored (overwritten or appended); every point where personal data is collected (sign-in, onboarding, forms, uploads, staff screens, imports); the languages and accessibility support in the interface; what the notice says today about data, purposes, retention, rights and contact (read the live text); how a changed notice is handled; which pages have no notice link. Resolve each binding name in `.dpdp-kit/project-bindings.md` to a real file or service, and ask the user each question under "Decide before building" that is still open. Do not guess.
2. Build the **inventory** of collection points: every place personal data is asked for or received, who enters it (the person or someone else), and which notice is shown there now. Mark each as covered or not.
3. Build `noticeStore`: versioned notice with date, sections per purpose, summary layer, language variants and a status (draft, published), following D1, D3 and D10.
4. Build `retentionSchedule` and `contactDirectory` as data the notice reads (D2, D8, D13); build `recipientRegistry` if it does not exist (D15).
5. Build `noticeRenderer`: the full notice and the `summaryLayer`, readable and operable by keyboard, resizable, with language set per part and with named links (WCAG rows R-45 to R-51).
6. Place the summary layer at each collection point from step 2 and a link from every entry point (D4, D5).
7. Build `acceptanceStore` as append-only records with notice version, time, channel and outcome (D9); add the trigger for a changed notice (D6, D14).
8. Restrict `noticeEditorRole`; log every edit and publish through `eventLogger` without personal data.
9. Remove or merge duplicate notice texts so one source remains (D10).
10. Make the screens, the public page, the data-access view and the emails read the same text and the same recipient and retention data.
11. Turn each line under "Verify" into an automated or manual test, including a keyboard-only and a screen-reader test, the negative tests and the edge tests.
12. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D16 and a list of rules marked "pending decision" or "legal basis TO VERIFY". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// One stored notice, versioned, per purpose, with a short summary layer.
type Notice = {
  version: number;
  publishedAt: string;
  language: string;
  summary: string;                               // first layer, shown at the point of collection
  purposes: {
    id: string;
    data: string[];
    why: string;
    recipients: string[];                        // read from recipientRegistry
    retention: { rule: string; period?: string };// read from retentionSchedule
  }[];
  rights: { right: string; whereToUse: string }[];   // each right links to a working screen
  contact: { role: string; channel: string; respondWithinDays: number }; // from contactDirectory
  complaint: { board: string; howTo: string };
};

// Show the notice before the request for data, in the person's language.
async function showBeforeCollection(person: PersonRef, step: string): Promise<void> {
  const notice = await noticeStore.published(person.language ?? "en");   // one source for every screen
  noticeRenderer.showSummary(notice, { step, focusFirst: true });        // keyboard reachable, language set
}

// Record each acceptance. Never overwrite; add a row.
async function recordAcceptance(person: PersonRef, notice: Notice, channel: string, outcome: "shown" | "accepted" | "declined") {
  if (!notice) throw new Error("notice not loaded");                     // never record "shown" for nothing
  await acceptanceStore.append({
    personId: person.id, noticeVersion: notice.version, channel, outcome, at: clock.now(),
  });
}

// A change that meets the trigger asks again.
function needsAgain(last: { version: number } | null, current: Notice, changeKind: "wording" | "material"): boolean {
  return !last || (current.version > last.version && changeKind === "material");  // D6
}

// Edits are limited and logged without personal data.
async function publish(editor: Actor, draft: Notice) {
  assertRole(editor, noticeEditorRole);
  await noticeStore.publish(draft);
  eventLogger.write({ type: "notice-published", version: draft.version, by: editor.id });
}
```

## Bad pattern

```typescript
// BAD: the notice is a link in a footer that is hidden on the pages where data is entered.
if (!["/landing", "/enrolment"].includes(path)) renderFooter();          // BAD: no notice where data is asked

// BAD: the acceptance is one overwritten flag, and withdrawal wipes the evidence.
person.noticeAcceptedAt = null; person.noticeVersion = null;             // BAD: no proof of what was shown

// BAD: the app and the website each keep their own text.
const inApp = "We keep your data for as long as needed.";               // BAD: vague, and not the text on the website

// BAD: retention is promised in text but no schedule or job exists.
const text = "Your data is deleted after 7 years.";                      // BAD: nothing in the system enforces it

// BAD: the notice claims a right that has no screen behind it.
rights.push({ right: "nominate", whereToUse: "" });                      // BAD: promise without a route

// BAD: failing to load the notice is recorded as acceptance.
try { notice = await load(); } catch { /* ignore */ } record("accepted"); // BAD: accepted what was never shown

// BAD: the "accept" step is the only record, and it is a condition of use for optional purposes.
if (!accepted) logout();                                                 // BAD: optional uses ride on a mandatory click

// BAD: the person can only read the notice by scrolling with a mouse.
box.onScroll = () => enableAccept();                                     // BAD: no keyboard path, no name or role
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never run against production.

- [ ] A new person, on first use, sees the notice (or its summary) before any personal data is entered. (positive)
- [ ] Every collection point in the inventory shows the summary layer and a link to the full notice. (positive)
- [ ] A page that collects personal data without the link fails the check. (negative)
- [ ] The notice states the data, purpose, retention rule, rights, contact and complaint route for each purpose. (positive)
- [ ] Each right named in the notice leads to a working screen or contact. (positive)
- [ ] The recipient list in the notice matches the recipient registry and the data-access view. (positive)
- [ ] The retention shown matches the retention schedule and the erasure job settings. (positive)
- [ ] A purpose, recipient or right added in the registry but missing from the notice is flagged before release. (negative)
- [ ] The notice is offered in each language decided in D3, and a person can switch. (positive)
- [ ] The language of each part is set, and a screen reader reads each part in the right language. (positive)
- [ ] With only a keyboard, the full notice can be read and accepted. (positive, edge)
- [ ] With a screen reader, the notice region, the controls and the errors have names and roles. (positive)
- [ ] At 200 percent text size the notice shows all content and the accept control works. (edge)
- [ ] Each link in the notice says what it does out of context. (positive)
- [ ] The notice shows its version and date. (positive)
- [ ] A new version published with a material change shows again, and the screen says what changed. (positive, edge)
- [ ] A wording-only change does not show again when D6 says it should not. (edge)
- [ ] People who agreed before are shown the notice as decided in D14. (positive)
- [ ] An acceptance is stored with version, time and channel, and a second acceptance adds a row. (positive)
- [ ] The application cannot update or delete an acceptance row. (negative)
- [ ] Withdrawing an acceptance adds a record and keeps the earlier record. (positive)
- [ ] When the notice service is down, the person is not recorded as having seen or accepted the notice. (negative, edge)
- [ ] The screen, the public page and the account view show the same text, version and date. (positive)
- [ ] A user without the editor role cannot edit or publish a notice. (negative)
- [ ] Each edit and publish creates a log entry with who, when and version, and with no personal data. (positive)
- [ ] Notice text containing script content is displayed as text and does not run. (negative)
- [ ] Staff and HR sign-ins follow D5. (positive)
- [ ] A person whose data was entered by someone else can read the notice written for them, as decided in D5. (positive)
- [ ] The notice does not name a right, recipient or retention rule that the system lacks. (negative)
- [ ] Log retention is at least one year; server clocks are synchronised. (positive)

## Evidence for audit

- The published notice for each version and language, with date, plus the history of versions.
- The inventory of collection points with the notice or summary shown at each, with screenshots.
- The recorded answers to D1 to D16 from `.dpdp-kit/project-bindings.md`, with who decided and when (including the legal answers for D2, D3, D4, D6 and D7).
- The compliance report from the last implementation step (rule, status, file).
- Test output for every "Verify" item, including the keyboard-only and screen-reader runs, with secrets removed.
- A sample of acceptance records for a test person showing shown, accepted, declined and withdrawn with versions.
- The retention schedule and the recipient registry as read by the notice, with their owners.
- The contact directory entry and a test message sent through the published contact route and its response time.
- The list of roles that can edit or publish a notice and a sample log of an edit.
- An accessibility test report (keyboard, screen reader, text resize, language).
- The log retention setting and the clock synchronisation setting.