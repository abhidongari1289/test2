# Control 14: Track Failed Attempts (keep a trustworthy record of every failed sign-in, check and access attempt)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-65 to R-68. CERT-In Directions of 28 April 2022 ((i) clock sync, (iv) 180-day log retention in India) are carried as R-71. Re-check all of them against the official text before sign-off. The breach-notification, erasure and accuracy provisions have not been opened (R-69, R-70, TO VERIFY) and are not cited as requirements.
**Type:** Feature
**Bindings:** `attemptRecorder`, `attemptStore`, `identifierPolicy`, `clientAddressResolver`, `failureClassifier`, `lockLink`, `recordReader`, `recordIntegrity`, `logForwarder`, `alertSink`, `accountNotifier`, `retentionJob`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 16 Forward Logs to SIEM, 17 Enable Delete Pipeline (numbers as assigned in the task list)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect, investigate and remediate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not mention failed-attempt tracking. This control is one technical safeguard that supports the duty, and the mapping to Rule 6(1) clauses is an interpretation to confirm with legal advice.

What the control means in the app: Every failed attempt to prove identity or to reach protected data (sign-in, one-time code, second factor, token, reset, refused access) leaves one structured record, written by default, on every channel, with time, route, outcome category, account if known, client address and a request identifier. The record never holds a password, code or token, treats the typed identifier as hostile input, cannot be edited or deleted by the application that wrote it, and is also kept in a separate system. The records feed lockout, alerts and administrator review. Reading them is access-controlled and itself recorded. They follow a documented retention period. An auditor can see the inventory of recorded events, the settings, sample records and test results.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 12). The defaults are proposals, not decisions.

- **D1 Scope of "failed attempts"** (R-07, R-08, R-09, R-24, R-31). Options: sign-in only / every identity proof (sign-in, one-time code, second factor, reset, token, refresh, single sign-on) / every identity proof plus refused authorisation, refused limits, input validation failures and sensitive-data refusals. Default if the team has no preference: every identity proof plus refused authorisation and refused limits, because ASVS 16.3.1 to 16.3.3 ask for all three groups and a gap in one channel hides an attack.
- **D2 Successes in the same record** (R-07, R-30). Options: failures only / successes and failures in one store with an outcome field / separate stores. Default if the team has no preference: one store with an outcome field, because ASVS 16.3.1 asks for both and a success after failures is the key signal.
- **D3 Can tracking be switched off?** (R-31, R-52). Options: never switchable / switchable only with an audited change and an alert / switchable per environment. Default if the team has no preference: switchable only with an audited change and an alert, because no source says either way and a silent off switch hides attacks. The recording switch must be separate from the lockout switch.
- **D4 System of record** (R-13, R-37, R-46). Options: the application database table / the separate log system / both with a daily comparison. Default if the team has no preference: both, because NIST asks for two copies and ASVS asks for a logically separate system.
- **D5 The identifier typed by the user** (R-06, R-15, R-25, R-33, R-54). Options: store as typed / store masked / store a keyed hash plus the internal account id when known / store only the internal account id. Default if the team has no preference: a keyed hash of the typed value plus the account id when known, because the sources restrict sensitive data in logs and an investigator can still correlate by hash. No source covers this directly.
- **D6 Source of the client address** (R-32, rate-limit notes ASVS 4.1.3 and 15.3.4). Options: the address set by the trusted proxy only / that address plus the raw forwarded chain labelled untrusted. Default if the team has no preference: the trusted address only, because a caller-chosen value in a record misleads investigators. Reuse the same resolver as the rate limiter (Control 12).
- **D7 Retention period** (R-01, R-36, R-49, R-67, R-71). Options: follow the Control 15 decision / 365 days / 180 days within India. Default if the team has no preference: the Control 15 decision, with no less than one year, because Rule 6(1)(e) says one year and no technical source gives a number. The erasure duties (R-70, TO VERIFY) may require removing the identifier earlier; confirm with legal advice.
- **D8 Alert thresholds and recipients** (R-28, R-51). Options: team sets a count, window and recipient per event type / start from a baseline measured for two weeks / none. Default if the team has no preference: a baseline measured first, then thresholds set by the team, because no source gives numbers and NIST says to know the baseline. Required alerts: spike of failures, lock, success after failures, recording failure, tracking switched off.
- **D9 Notifying the account holder** (R-20, R-61). Options: on lock only / on lock and on a success after failures / none. Default if the team has no preference: on lock and on a success after failures, through a channel the attacker has not used, because ASVS 6.3.5 (L3) asks for it. The channel and wording are a decision; the message must not reveal whether an account exists.
- **D10 Who can read the records** (R-12, R-22, R-23, R-41, R-47). Options: security administrators only / security administrators and support leads, with masked fields / any administrator. Default if the team has no preference: security administrators only, with each view recorded, because NIST says users should have no access to most logs and asks for access to be logged.
- **D11 Attribution across systems** (R-12, section 12 item 11). Options: attribute a failure only to the system and account that received it / allow shared login names to link accounts. Default if the team has no preference: attribute only to the system that received the attempt, because a failure on one system must not lock or taint an account on another.
- **D12 When the record cannot be written** (R-14, R-29, R-38, R-50). Options: refuse the sign-in (fail closed) / allow it with an alert and buffer the record / fail closed for sensitive classes only. Default if the team has no preference: allow with an alert and a local buffer that is replayed, for failures of the log store, but never drop failure records silently, because sources conflict (the Top 10 says fail closed; the OWASP Logging sheet says logging failures must not stop the application). Record the choice.
- **D13 Volume** (section 12 item 15, R-43). Options: one record per failure / one record per failure with a summary counter after a threshold / summary only above a threshold. Default if the team has no preference: one record per failure with a rolling summary counter, because the unit count matters for investigation and NIST warns against excess.
- **D14 Target ASVS level** (section 1 of the notes). Options: L1 / L2 / L3. Default if the team has no preference: L2, because the V16 rows are L2, noting that 6.3.5 and 14.2.7 are L3.
- **D15 Event vocabulary** (R-30, R-31, R-32). Options: adopt the OWASP event names and levels / own names mapped to them / free names. Default if the team has no preference: own names mapped to the OWASP ones, because the vocabulary is guidance and a mapping keeps the SIEM rules portable.
- **D16 Boundary with other controls.** Options: this control owns what is recorded about failures; Control 12 owns counting and locking; Control 13 owns data-change logs; Control 15 owns retention; Control 16 owns forwarding; Control 17 owns deletion / each control keeps its own copy. Default if the team has no preference: the first, because every rule should have one owner.
- **D17 Integrity method** (R-12, R-37, R-48). Options: append-only table with no update or delete rights for the application / digest chain stored elsewhere / write-once storage. Default if the team has no preference: an append-only table plus the separate copy (D4), because the Top 10 names append-only tables and NIST asks for protected digests.
- **D18 Tracking records of administrator actions** (R-02, R-30). Options: lock, unlock and records views kept as their own records / only the final account state kept. Default if the team has no preference: each lock, unlock and view is its own record with who and when, because the current state alone cannot show history.
- **D19 Tests for the recording itself** (section 12 item 13). Options: write the steps ourselves from the rules / wait for a published test guide to be read / both. Default if the team has no preference: write the steps ourselves, because no source read gives a test for failure logging.
- **D20 NIST sources** (R-55, R-62). Options: cite SP 800-92 (2006) for principles / wait for Rev. 1 to be finalised / both. Default if the team has no preference: cite the 2006 version for principles and mark the draft as not final.

## Rules

**Coverage**
- Every failed sign-in, one-time code check, second-factor check, password reset step, token or refresh refusal and single sign-on failure MUST produce a record. (R-07, R-24; see D1)
- Every refused authorisation, input validation failure and refused limit SHOULD produce a record, and MUST do so for the classes chosen in D1. (R-08, R-09, R-24, R-31; see D1)
- A success that follows failures MUST be recorded and MUST be marked as such. (R-07, R-30; see D2)
- Recording MUST NEVER depend on a switch that is off by default. (R-52; see D3)
- A change to the recording switch MUST be audited and MUST raise an alert. (R-31, R-52; see D3)
- Every channel MUST record failures in the same format. (R-05, R-42)

**Record content**
- Each record MUST carry the time, route, outcome category, account if known, client address, user agent and a request identifier. (R-02, R-05, R-07, R-42)
- Times MUST be in UTC or with an explicit offset, from synchronised clocks. (R-03, R-44, R-71)
- The category MUST come from a fixed list and MUST NEVER be decided by matching words in an error message. (R-05, R-30; see D15)
- The identifier field MUST follow D5 and MUST NEVER hold a password, one-time code or token. (R-06, R-25, R-33, R-54)
- The client address MUST come from the trusted resolver and a caller-supplied header MUST NEVER be used as the address. (R-32; see D6)
- Untrusted input MUST be limited in length and neutralised before it is written. (R-11, R-26, R-37, R-56)
- A field MUST NEVER be cut short in a way that hides the category, time or request identifier. (R-56)
- Personal data in application logs, such as phone numbers and employee identifiers, MUST be masked. (R-25, R-54)

**Links to lockout and alerts**
- A failure MUST be attributed only to the system and account that received it. (R-12; see D11)
- A lock and an unlock MUST each be recorded with who or what caused it, the reason and the time. (R-02, R-30; see D18)
- A spike of failures, a lock and a success after failures MUST raise an alert. (R-28, R-30, R-38, R-51; see D8)
- The account holder MUST be told through a separate channel when the account is locked. (R-20, R-61; see D9)
- A refusal or lock message MUST NEVER reveal whether an account exists. (R-21)

**Protection of the records**
- The application MUST NOT be able to edit or delete its own failure records. (R-12, R-37; see D17)
- Records MUST be copied to a separate system. (R-13, R-46, R-58; see D4)
- Transport to the separate system MUST be authenticated and encrypted. (R-45, R-58)
- Access to the records MUST be limited to the roles chosen in D10, and every view MUST be recorded. (R-22, R-23, R-27, R-47; see D10)
- A list of blocked or failed accounts shown on a screen MUST mask personal data unless the viewer has a reason and the view is recorded. (R-06, R-25, R-47)
- Reading a record MUST NEVER be possible without an authenticated administrator. (R-22, R-23)

**Failure of recording**
- When a record cannot be written, the system MUST follow the decision in D12 and MUST raise an alert. (R-14, R-29, R-38, R-50)
- A failed write MUST NEVER be dropped silently. (R-10, R-14)
- Tracking itself MUST be monitored, and a source that stops sending MUST raise an alert. (R-28, R-52)

**Retention and disposal**
- The retention period for failure records MUST be documented and enforced. (R-01, R-16, R-49; see D7)
- Failure records MUST be kept for at least one year unless law requires longer, and for at least 180 days within India. (R-67, R-71; see D7)
- Records past their period MUST be disposed of by a scheduled job that is itself recorded. (R-18, R-53)
- Backups and archives MUST follow the same period. (R-53)

**Inventory and governance**
- An inventory MUST list every recorded event type, its fields, destination, access and retention. (R-01, R-04, R-16)
- Records MUST go only to destinations in the inventory. (R-04)
- The inventory MUST be reviewed whenever a new sign-in channel is added. (R-01)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks, every channel where a person proves identity or is refused access, what is recorded today for each, the switches that enable recording, the shape and size limits of the stored record, where the identifier and client address come from, what reads the records, how long they live, where application logs go and whether they are redacted, and how a lock is recorded. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **channel inventory**: every route and channel where an attempt can fail, grouped into classes (sign-in, one-time code, second factor, reset, token and refresh, single sign-on, authorisation refusal, limit refusal, input rejection).
3. Define the **record format** in `attemptStore`: fixed category list (D15), field lengths, request identifier, outcome field (D2), and the identifier handling from `identifierPolicy` (D5).
4. Build `clientAddressResolver` following D6 and reuse it for every record.
5. Build `attemptRecorder`: one call that every channel uses, input neutralised and limited, never keyed on message text, with a failure path that follows D12 and raises an alert.
6. Make recording independent of the lockout switch and of any default-off flag, and audit any change (D3).
7. Link `lockLink` and `failureClassifier` to the records: record locks and unlocks with who and why (D18), attribute failures only to the receiving system (D11).
8. Protect the records with `recordIntegrity`: append-only for the application (D17), and send a copy through `logForwarder` with authenticated, encrypted transport (D4).
9. Build `recordReader` with role checks (D10), masking, and a record of each view.
10. Wire alerts to `alertSink` using D8, and notices to `accountNotifier` using D9.
11. Set retention in `retentionJob` from D7, include backups, and record each run.
12. Mask personal data in application log lines (phone numbers, employee identifiers) and review the log inventory.
13. Turn each line under "Verify" into an automated or manual test.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D20 and a list of rules marked "pending decision". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// One recorder for every channel. Category from a fixed list, never from message text.
type Category = "bad_credential" | "unknown_account" | "locked" | "bad_code" | "expired_code"
  | "bad_second_factor" | "token_refused" | "forbidden" | "limit_refused" | "input_rejected";

function recordAttempt(req: Req, outcome: "failure" | "success", category: Category | null, accountId: string | null) {
  const typed = String(req.body?.identifier ?? "").slice(0, 255);             // limited length
  const entry = {
    at: new Date().toISOString(),                                              // UTC
    requestId: req.id,
    route: req.routeName,                                                      // named route, not the raw path
    outcome, category,
    accountId,
    identifierKey: keyedHash(typed),                                           // never the raw value (D5)
    address: clientAddress(req, TRUSTED_HOPS),                                 // trusted resolver only (D6)
    userAgent: neutralise(String(req.headers["user-agent"] ?? "")).slice(0, 300),
  };
  try { attemptStore.append(entry); logForwarder.send(entry); }
  catch (e) { buffer.push(entry); alert("attempt-record-failed"); }            // never drop silently (D12)
}

// Same answer for the caller whatever happened.
function signInFailed(): never { throw unauthorized("Sign-in failed. Check your details and try again."); }

// A lock is its own record, with who and why.
function recordLock(accountId: string, reason: "max_attempts" | "admin", actor: string) {
  attemptStore.append({ at: new Date().toISOString(), event: "lock", accountId, reason, actor });
}
```

## Bad pattern

```typescript
// BAD: recording is off unless a flag is set.
if (process.env.TRACK_FAILURES !== "true") return;                  // BAD: silent off by default

// BAD: the category is guessed from words in an error message.
const cat = message.includes("password") ? "bad_credential" : "other";   // BAD: breaks when text changes

// BAD: the raw typed identifier and the first forwarded address are stored.
store.add({ identifier: req.body.username, ip: req.headers["x-forwarded-for"].split(",")[0] });   // BAD

// BAD: a password or code ends up in a log line.
logger.error(`Login failed for ${user} with ${password}`);          // BAD: secret in a log

// BAD: only some channels are recorded, so attackers use the others.
loginRoute.use(record); /* BAD: one-time code, second factor, reset not recorded */

// BAD: the record can be edited by the application.
await db.query("UPDATE attempts SET identifier = $1 WHERE id = $2", [x, id]);   // BAD: application can rewrite

// BAD: a write failure is swallowed.
try { await store.add(entry); } catch { /* BAD: nothing recorded, nobody told */ }

// BAD: every call of a normal route writes a row, so real failures drown.
app.use((req, res, next) => { store.add({ route: req.path }); next(); });   // BAD: excess logging

// BAD: the blocked list shows names and emails in clear to anyone.
return users.map(u => ({ name: u.name, email: u.email }));          // BAD: no masking or access record
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Keep request counts small, never run against production, and stop if a test starts to degrade the environment.

- [ ] A wrong password for a test account produces one record with time, route, category, account, address, user agent and request identifier. (positive)
- [ ] A wrong one-time code, a wrong second-factor code, a failed reset step and a refused token each produce a record. (positive)
- [ ] A failed sign-in through every other channel in the inventory (including single sign-on) produces a record. (negative)
- [ ] A refused authorisation and a refused limit each produce a record for the classes chosen in D1. (positive)
- [ ] A success after failures is recorded and marked. (positive)
- [ ] With the lockout feature off, failures are still recorded. (negative)
- [ ] Switching recording off is refused for an ordinary user, is audited and raises an alert. (negative, positive)
- [ ] No record holds a password, one-time code or token, including when the user types one into the identifier field. (negative)
- [ ] An identifier with line breaks, delimiters or control characters is neutralised in the record and in the log line. (negative)
- [ ] An identifier of 5,000 characters is cut to the stored limit and does not make the write fail or hide other fields. (edge)
- [ ] A forged forwarded-address header does not change the address stored in the record. (negative)
- [ ] The category of a failure does not change when the wording of the error message changes. (negative)
- [ ] Failures for the same login name on two systems are recorded against the receiving system only. (negative)
- [ ] A lock and an unlock each produce a record with who or what caused it and the reason. (positive)
- [ ] The application's own database account cannot update or delete a failure record. (negative)
- [ ] A copy of each record reaches the separate system, and a daily comparison shows no gaps. (positive)
- [ ] The transport to the separate system is encrypted and authenticated. (positive)
- [ ] With the log store stopped, the system follows the decision in D12 and an alert fires. (negative)
- [ ] After the log store returns, buffered records are replayed with no loss and no duplicates. (edge)
- [ ] A spike of failures, a lock and a success after failures each raise an alert. (positive)
- [ ] The account holder receives a notice through a separate channel on lock. (positive)
- [ ] The answer for a locked, an unknown and a wrong-credential case is identical in status, message and timing. (negative)
- [ ] An ordinary user cannot read the records or the blocked list. (negative)
- [ ] A permitted administrator can read the records, personal data is masked, and the view is recorded. (positive)
- [ ] Phone numbers and employee identifiers are masked in application log lines. (negative)
- [ ] The retention job removes a record older than the period, is itself recorded, and leaves newer records. (positive, edge)
- [ ] Backups follow the same period. (edge)
- [ ] Server clocks are synchronised and the record times are in UTC or with an offset. (positive)
- [ ] The inventory lists every recorded event type with fields, destination, access and retention, and every channel found by searching the code has a row. (edge)

## Evidence for audit

- The channel inventory and the inventory of recorded events (fields, destination, access, retention).
- The recorded answers to D1 to D20 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with request and response captures (secrets removed).
- Sample failure, lock, unlock and success-after-failure records with personal data masked.
- The setting and audit trail for the recording switch, and the test alert for switching it off.
- A capture showing the database account rights on the record table (no update or delete).
- The comparison report between the application store and the separate system.
- The alert rules with thresholds (D8) and a recorded test alert for each event type.
- The access list for the records and a sample view-audit entry.
- The retention setting, a retention job run log and the clock synchronisation setting.
- A sample of masked application log lines.
- The account-holder notice text and a sample delivery record.
