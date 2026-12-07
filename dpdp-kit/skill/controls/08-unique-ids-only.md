# Control 08: Unique IDs Only (every actor has its own ID, and people are referred to by that ID, not by personal data)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(a) (masking and virtual tokens), Rule 6(1)(b) (access control), Rule 6(1)(c) (visibility of access through logs), Rule 6(1)(e) and Rule 8(3) (log retention), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-65 to R-70. Re-check them against the official text before sign-off. The Act's purpose-limitation, minimisation, accuracy, erasure and breach provisions have **not** been opened (R-71 to R-74, TO VERIFY) and are not cited.
**Type:** Feature
**Bindings:** `actorRegistry`, `identifierIssuer`, `actorContext`, `serviceIdentityStore`, `identityMappingStore`, `identityLookupService`, `logSanitizer`, `accessChecker`, `accountReview`, `eventLogger` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 13 Enable CRUD Logs, 14 Track Failed Attempts, 15 Retain Logs for 12 Months, 16 Forward Logs to SIEM, 17 Enable Delete Pipeline, 18 Allow User Corrections

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes data security measures such as encryption, obfuscation, masking or virtual tokens (6(1)(a)), measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect and investigate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e), and Rule 8(3)). A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not use the words "unique ID". This control is one technical safeguard that supports the duty: it makes access traceable to one actor, and it keeps personal data out of places where it does not need to be. The mapping to Rule 6(1) clauses, and whether an opaque identifier counts as a "virtual token", are interpretations to confirm with legal advice. The strongest technical sources are NIST SP 800-53 Rev. 5 (IA-2, IA-4, AC-2) and NIST SP 800-63-4. OWASP ASVS v5.0.0 has no row on unique identification, shared accounts or pseudonymisation (section 1 of the notes, "Gaps in ASVS").

What the control means in the app: Every person, employee, partner, service, scheduled job and integration has its own identifier, issued in one place, never shared and never given to anyone else later. No login is used by more than one actor. Special numbers such as 0, -1 or 1 never stand for "the system" or carry hidden privilege. Every audit record names one verified actor taken from the authenticated session, never from a value the caller sends. A person is referred to by an opaque identifier in addresses, tokens, logs, file names, cache keys, queue messages and calls between services; name, email, phone and national ID stay in the one store that needs them, and looking them up is controlled and logged. Knowing an identifier never gives access: every request is checked against the caller's permission. An auditor can see the account register, the identifier rules, a clean log sample and test results.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 11). The defaults are proposals, not decisions.

- **D1 Target ASVS level** (R-01 to R-17). Options: L1 / L2 / L3. Default if the team has no preference: L2, because most cited rows are L1 or L2 and a few are L3.
- **D2 Which source anchors "unique identification"** (R-23, R-25, R-38). ASVS has no such row. Options: anchor on NIST SP 800-53 and SP 800-63A / 63C and use ASVS only for related rows / wait for the ASVS V9 and V10 text / write the rules without a standards anchor. Default if the team has no preference: anchor on NIST, because it is the only source read that states the rule. SP 800-63 is written for identity providers, so applying it to an application's own accounts is an interpretation.
- **D3 Shared and group accounts** (R-19, R-20, R-21, R-02). Options: prohibit them entirely / allow them only under written conditions (the NIST enhancement) / allow them for named teams. Default if the team has no preference: prohibit for people. Emergency (break-glass) accounts exist only as named accounts that one person checks out, with each use tied to that person, because NIST only says organisations may wish to prohibit them and a shared login breaks accountability.
- **D4 Reuse rule for IDs, login names and contact details** (R-25, R-26, R-36). NIST leaves the reuse period as a parameter. Options: never reuse / reuse after a fixed period / block reuse for as long as any record refers to it. Default if the team has no preference: never reuse the surrogate ID; block reuse of login names and contact details for at least as long as logs and records that refer to them are kept (not less than the one-year log retention in R-69), because old records must not point to a new person.
- **D5 Business codes after deletion** (employee code, policy number) (R-25). Options: block reuse among all rows including deleted ones / allow reuse and link the new holder to a new ID / allow reuse. Default if the team has no preference: block reuse among all rows including deleted ones; any exception follows D21. No source covers business codes directly; this extends IA-4.
- **D6 ID format outside the service** (R-49, R-50, R-54, R-56, R-08, R-51). Options: random everywhere / sequential internal key plus a random identifier outside the service boundary / sequential everywhere. Default if the team has no preference: sequential keys allowed inside one service, and a random identifier from a cryptographically secure generator for anything shown outside it, because OWASP calls random IDs only defence in depth and RFC 9562 says UUIDs are not secrets.
- **D7 Email or phone as identity** (R-39, R-16, R-07, R-27, R-57). Options: attribute only / verified login handle only, never the identity key / identity key. Default if the team has no preference: verified login handle only, because contact details change and get reassigned, and the sources say to identify by a stable identifier plus issuer.
- **D8 Machine actor model** (R-02, R-24). Options: one identity per service / one per service and per scheduled job / one per job run. Default if the team has no preference: one per service and per scheduled job, with a run identifier in the log, because it keeps actions separable without creating thousands of identities.
- **D9 System or unknown actor** (R-29, R-60, R-64). No source names this. Options: one reserved actor per component identity / one global system actor / refuse requests that have no verified actor. Default if the team has no preference: a named identity per component, and refusal of any request with no verified actor, because a default number hides who acted.
- **D10 Labelling identifier spaces** (R-36, R-39, R-41). Options: a type label on every stored actor reference / one registry of globally unique IDs / mapping tables. Default if the team has no preference: a type label on every stored actor reference for existing data, and one registry for new builds, because the same number must never mean two people.
- **D11 What counts as personal data in an identifier** (R-44, R-63, R-66). Options: name, email, phone, national ID, login name, employee code, address, birth date / that list plus network addresses and device identifiers / a narrower list. Default if the team has no preference: the first list, with network and device identifiers treated as personal until legal review, because the Logging Vocabulary page says such fields may be personal data.
- **D12 Raw identifiers in security logs** (R-04, R-61, R-30). Failed sign-in records may need the typed value. Options: keyed hash in general logs and the raw value only in a restricted authentication store with its own retention / always keyed hash / always raw. Default if the team has no preference: the first, because it keeps investigation possible and removes personal data from the wide log estate. Coordinate with control 14.
- **D13 Token claims** (R-16, R-39, R-40). Boundary with control 11. Options: opaque identifier and issuer only / plus a few non-personal attributes / plus email. Default if the team has no preference: opaque identifier and issuer only, because tokens travel through browsers, logs and proxies.
- **D14 Different identifier per external recipient** (R-40). Options: same identifier for everyone / a different one per recipient where correlation is not needed / always different. Default if the team has no preference: different per recipient where the recipient does not need to correlate, because it stops recipients joining records about one person.
- **D15 How the pseudonym is made** (R-46, R-54). Options: random identifier with a mapping table / keyed hash (secret key) / encryption. Default if the team has no preference: random identifier with a mapping table; keyed hashes only for lookup values in logs, because a derived value cannot be changed or erased on its own and OWASP advises against encrypting identifiers.
- **D16 Who may look up the person behind an ID** (R-46, R-47, R-48). Options: a named role with every lookup logged / any support user / the owning service only. Default if the team has no preference: a named role, with every lookup logged.
- **D17 Existing data that already holds personal data in identifiers or logs** (R-45, R-61). Options: stop new writes only / scrub on the retention schedule / scrub now. Default if the team has no preference: stop new writes and scrub on the schedule set by controls 15 and 17.
- **D18 Boundary with other controls.** Options: this control owns what identifies an actor and whether personal data appears in identifiers, tokens and logs, while 13 owns events and fields, 14 failed-attempt records, 11 token lifetime and signing, 17 and 18 erasure and correction / each control keeps its own rules. Default if the team has no preference: the first, because every rule should have one owner.
- **D19 What stays in audit records after erasure** (R-46, R-69, R-72). Options: keep the opaque ID and delete the mapping and personal data / keep both until retention ends / delete the records. Default if the team has no preference: keep the opaque ID and delete the mapping and personal data, subject to legal review of how Rule 8(3) retention and erasure rights interact (TO VERIFY).
- **D20 DPDP mapping** (R-66, R-67, R-68). Options: cite 6(1)(a), 6(1)(b) and 6(1)(c) / cite only 6(1)(b) and 6(1)(c). Default if the team has no preference: cite all three and mark the mapping for legal confirmation.
- **D21 Exceptions.** Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because no source covers this and an auditor will ask.

## Rules

**Actors and accounts**
- Every actor type (employee, customer, partner user, administrator, service, scheduled job, integration) MUST be listed in `actorRegistry` with an identifier format and an owner. (R-18, R-25, R-23, R-24)
- Every actor MUST have its own identifier. (R-23, R-24, R-36, R-38)
- A shared, group or generic account used by people MUST NEVER exist. (R-19, R-20, R-21, R-02; see D3)
- A credential MUST NEVER be used by more than one actor. (R-21, R-28, R-02)
- Default, vendor, seeded and test accounts MUST be removed or disabled before release, and any seeded identity MUST NEVER exist in production. (R-01, R-02, R-28)
- Accounts no longer tied to a person, and accounts inactive beyond the documented period, MUST be disabled. (R-22, R-43)
- Account creation, change, disabling and deletion MUST be logged with the actor and the time. (R-34, R-63, R-18)

**Issuing and reuse**
- An identifier MUST be issued by one component (`identifierIssuer`), and a caller MUST NEVER choose or supply it. (R-25, R-38)
- An identifier MUST identify exactly one actor in its context and MUST NEVER be assigned to another. (R-36, R-25, R-38; see D4)
- An identifier, login name or contact detail MUST NEVER be reissued to another actor within the period decided in D4, and soft-deleted rows MUST count as taken. (R-25, R-26)
- A business code MUST be unique across all rows including deleted ones, unless an exception approved under D21 applies. (R-25; see D5)
- Email, phone, login name and business codes MUST be stored as attributes and MUST NEVER be the key that identifies the actor. (R-39, R-07, R-16, R-57; see D7)
- Changing an email or phone number MUST NEVER move an account to a different person, and a newly claimed contact detail MUST be verified first. (R-07, R-16, R-57)
- An account identifier MUST NEVER equal a public identifier such as the local part of an email address. (R-27)
- Where more than one identifier space exists, every stored actor reference MUST carry its type or scope. (R-39, R-41, R-36; see D10)

**Service and system actors**
- Every service, scheduled job and integration MUST have its own identity with least privilege. (R-02, R-23, R-24; see D8)
- An automated action MUST be recorded under the identity of the service or job that ran it and, when it acts for a person, also under that person's identifier. (R-23, R-06, R-31, R-29)
- Each inbound partner or client MUST have its own client identity. (R-24, R-02)
- A service identity MUST NEVER be usable for interactive sign-in, and the check MUST compare names the same normalised way in every sign-in path. (R-57, R-02)
- A special number or value (such as 0, -1 or "system") MUST NEVER carry privilege or stand for more than one meaning. (derived from R-36, R-64; see D9)
- A request with no verified actor MUST NEVER be recorded under a real or privileged identity. (R-29, R-60, R-64; see D9)

**Attribution**
- The actor on every audit record MUST come from the authenticated session and MUST NEVER come from a value the caller supplies. (R-53, R-60, R-03)
- Every service that can be reached without the gateway MUST verify the actor itself. (R-64, R-05, R-06)
- Every audit record MUST hold the actor identifier, the actor type and the time. (R-29, R-03, R-59)
- A record of a person's actions MUST stay traceable to the same identifier after the person's email, phone or name changes. (R-36, R-38)
- A caller MUST NEVER be able to set an owner, actor or role field through request data. (R-62, R-05)

**Opaque identifiers, no personal data**
- A person MUST be referred to by an opaque identifier in URLs, headers, tokens, file names, cache keys, queue messages and calls between services. (R-09, R-58, R-39, R-55, R-66)
- Name, email, phone, national ID and login name MUST NEVER appear in a URL path or query string. (R-09, R-13, R-55; see D11)
- An opaque identifier MUST NEVER be built from, or be reversible to, personal data. (R-40, R-46, R-37, R-58; see D15)
- A token MUST carry the opaque identifier and the issuer and MUST NEVER carry name, email or phone. (R-16, R-39, R-40; see D13)
- Browser storage and cookies MUST NEVER hold personal data other than the session token. (R-10)
- Logs and audit records MUST hold the opaque identifier instead of personal data, except in a protected store allowed by D12. (R-04, R-61, R-30, R-44, R-68)
- Every log writer MUST pass its fields through `logSanitizer`, and the sanitizer's field list MUST cover every identifier field, including login names and personal names. (R-61, R-04)
- A response or export MUST contain only the identifier and the fields needed for its purpose. (R-12, R-45)
- Personal data MUST NEVER be copied to another service when the identifier is enough for it. (R-45, R-47, R-66)
- Where D14 says per recipient, each external recipient MUST receive a different identifier for the same person. (R-40)
- The mapping from identifier to person MUST be kept in `identityMappingStore`, apart from the data that uses the identifier, with access limited to named roles and every lookup logged. (R-46, R-47, R-48, R-68; see D16)

**Guessing and access**
- Every request for a record MUST be checked against the caller's permission on that record, whatever the form of the identifier. (R-05, R-53, R-64)
- An identifier MUST NEVER be treated as a secret or as a permission. (R-49, R-54)
- An identifier shown outside the service boundary MUST be random and from a cryptographically secure generator, as decided in D6. (R-54, R-56, R-50)
- A value that must be unguessable (reset link, session reference, invitation) MUST be a secure random value of at least 128 bits and MUST NEVER be an identifier. (R-08, R-49)
- An identifier MUST NEVER carry meaning: no name, role, MAC address, host or creation time. (R-51, R-52, R-58)
- A missing record and a forbidden record MUST get the same answer. (R-55)

**Erasure and review**
- On a valid erasure, the mapping and the personal data MUST be removed, and the opaque identifier MAY stay in records that must be kept, as decided in D19. (R-46, R-69; see D19)
- The account register MUST be reviewed at a documented frequency, listing every account, its type, its owner and its last use. (R-18)
- Identity-related audit records MUST be kept for the period decided in control 15. (R-69)
- An exception MUST be written, time-limited, approved and kept in a register. (see D21)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: the frontend and backend frameworks and the gateway chain; every place a person or actor is defined and how each table or store makes its keys; every login, email, phone and business-code field and whether it is unique; every shared, generic, default, seeded or system account; every special number or value used for "system" or "unknown"; how automated jobs and integrations identify themselves; where the actor for audit records comes from; where personal data appears in URLs, tokens, headers, file names, cache keys, queue messages, logs and calls between services; how identifier spaces are told apart; what protections for personal data exist and whether they are on by default; how ownership checks are done per route; and what identifier-related tests exist. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **actor inventory** in `actorRegistry`: every actor type, its identifier format, its owner, how it is created and removed, and whether it signs in.
3. Build `identifierIssuer` following D4, D5, D6 and D10: one place that issues identifiers, never accepts a caller-supplied one, never reissues, and records retired login names, contact details and business codes so reuse is blocked.
4. Remove or disable shared, default, seeded and test accounts (D3), replace special numbers with named identities (D9), and give each service, job and integration its own identity in `serviceIdentityStore` (D8). Make the sign-in block for service identities one shared check.
5. Build `actorContext`: it takes the actor only from the verified session, makes every entry point verify it, and refuses requests without one. Remove any place where the caller can supply the actor, owner or role.
6. Make every audit record carry actor identifier, actor type and time, and label identifiers with their type or scope (D10).
7. Introduce `identityMappingStore` and `identityLookupService` (D15, D16): the opaque identifier is random, the person's data is looked up only through the service, by named roles, with every lookup logged.
8. Replace personal data in URLs, tokens, headers, file names, cache keys, queue messages and service calls with the opaque identifier (D7, D13, D14). Move any sensitive value from the address into the body.
9. Build `logSanitizer`: replace or mask personal fields in every log writer, make the field list cover every identifier field, and apply D12 to security records. Stop new writes of personal data (D17).
10. Put `accessChecker` on every route that takes an identifier: check permission on the record, scope lookups to the caller, give the same answer for missing and forbidden, and use secure random values for anything that must be unguessable.
11. Set up `accountReview`: a periodic report of all accounts, types, owners and last use, with disabling of stale accounts, and logging of account lifecycle events to `eventLogger`.
12. Record every exception under D21, and apply D19 to erasure.
13. Turn each line under "Verify" into an automated or manual test, including the negative tests.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that shows it), the list of accounts removed or changed, the list of places where personal data was replaced by an identifier, the decisions D1 to D21 and the answers given, the open exceptions, and the items still TO VERIFY. Hand it to the user for review.

## Correct pattern

Language-neutral pseudocode. It shows the rules applied, not a specific framework.

```text
// 1. Issue: only the issuer creates identifiers; never reissue; block reuse.
function createActor(type, attributes):
    if retiredRegister.contains(attributes.loginName)      // rule: no reuse
        refuse("name unavailable")
    id = secureRandomId()                                  // random, no meaning
    registry.insert(id, type, owner)                       // type label on every reference
    mapping.store(id, attributes.name, attributes.email, attributes.phone)  // separate store
    return id

// 2. Attribute: the actor comes from the verified session only.
function handleRequest(request):
    actor = verifySession(request).actorId                 // never from a header or body field
    if actor is missing: refuse(401)
    record = store.findOwnedBy(actor, request.recordId)    // permission checked on every record
    if record is missing: refuse(404)                      // same answer as "forbidden"
    audit.write(actorId = actor, actorType = "person", action, recordId, time)  // IDs only
    return record

// 3. Services: each has its own identity; acting for a person records both.
function runJob(job, onBehalfOf):
    audit.write(actorId = job.identity, actorType = "job", runId, onBehalfOf = onBehalfOf)

// 4. No personal data in addresses, tokens or logs.
url   = "/members/" + opaqueId + "/profile"                // not the email
token = { sub: opaqueId, iss: issuer }                     // no name, email or phone
log.info("profile viewed", { actor: actorId, member: opaqueId })   // sanitizer strips personal fields
```

## Bad pattern

```text
// BAD: one login used by a whole team.
login("claims-desk", sharedPassword)

// BAD: "system" is a number, and a missing actor defaults to it.
actor = request.header("user-id") or 0                    // caller-supplied; 0 means system
if actor == -1: skipChecks()                              // magic value carries privilege

// BAD: the caller chooses who the record belongs to.
record.createdBy = request.body.userId

// BAD: personal data in the address, token and log.
url   = "/reset/" + user.email
token = { sub: user.id, name: user.name, email: user.email }
log.info("login ok for " + user.email + " phone " + user.phone)

// BAD: the next number is a valid record, and nothing checks the owner.
GET /employees/1042   ->  /employees/1043

// BAD: a deleted employee's code is given to a new hire.
INSERT employee(code = "E-77")  // old audit rows now point to the new person
```

## Verify

Run these in a test environment with test accounts and fake data only.

- [ ] The actor register lists every actor type with identifier format and owner. (positive)
- [ ] Two accounts cannot be created with the same login name, email or phone where the decision says unique. (negative)
- [ ] After soft-deleting a test account, a new account with the same login name, email, phone or business code is refused (or follows the recorded exception). (negative, edge)
- [ ] A caller cannot supply an identifier when creating an actor; the issuer's value is used. (negative)
- [ ] No two actors share an identifier, and every identifier carries its type or scope. (positive)
- [ ] Searching the user store and the sign-in configuration finds no shared, group, generic, default, seeded or test account in the production configuration. (negative)
- [ ] Two people cannot sign in with the same credential at the same time without an alert, and one credential belongs to one account. (negative)
- [ ] Every service, job and integration signs in with its own identity, and each service identity is refused at interactive sign-in. (positive, negative)
- [ ] Signing in as a service identity with different letter case and spacing, in every sign-in path, is refused. (negative, edge)
- [ ] No special number (such as 0, -1 or 1) or value grants privilege, and none appears in audit records as an actor. (negative)
- [ ] A request with no actor, a forged actor header, or an actor in the body is refused or ignored, and the audit record shows the verified actor. (negative)
- [ ] A direct call to a service that skips the gateway, with a forged actor, is refused or not reachable. (negative)
- [ ] A caller cannot set an owner, actor or role field through request data. (negative)
- [ ] A scheduled job writes records under its own identity, with a run identifier. (positive)
- [ ] When a job acts for a person, the record holds both identifiers. (positive)
- [ ] Every audit record holds actor identifier, actor type and time. (positive)
- [ ] After changing a test user's email, phone and name, earlier audit records still point to the same identifier. (edge)
- [ ] Changing an email to one that belonged to a deleted account gives no access to that account's data. (negative)
- [ ] A new email or phone claim is verified before it is used for sign-in or recovery. (positive)
- [ ] No URL path or query string, request log or browser history entry contains name, email, phone, national ID or login name. (negative)
- [ ] A decoded token holds only the opaque identifier and the issuer. (positive)
- [ ] Browser storage and cookies hold no personal data apart from the session token. (negative)
- [ ] File names, cache keys and queue messages hold no personal data. (negative)
- [ ] After login, profile edits, one-time code use and a failed login with a distinctive fake email and phone, a search of every log store finds no raw email, phone, name or login name (except in the store allowed by D12). (negative)
- [ ] The log sanitizer's field list includes login names and personal names, and a new personal field added in a test is masked. (negative, edge)
- [ ] A response or export contains no personal fields beyond what the screen needs. (negative)
- [ ] A call between two services carries the identifier and not the email. (negative)
- [ ] Two different external recipients receive different identifiers for the same test person where D14 requires it. (positive)
- [ ] An identifier cannot be turned back into personal data without the mapping store, and the mapping store is not reachable by ordinary users. (negative)
- [ ] Every identity lookup writes a log entry with actor and time. (positive)
- [ ] Asking for another test user's record by changing the identifier in the address, in every read, update, delete and export route, is refused. (negative)
- [ ] A missing record and a forbidden record return the same status, message and timing. (negative)
- [ ] Knowing a valid identifier of a record gives no access without permission. (negative)
- [ ] Identifiers outside the service boundary are random and not in sequence across a sample of new records. (negative)
- [ ] Unguessable values such as reset links are random values of at least 128 bits and are not identifiers. (positive)
- [ ] An identifier contains no name, role, host or creation time. (negative)
- [ ] An account that is inactive past the documented period, or no longer tied to a person, is disabled. (positive)
- [ ] The account register review ran at the documented frequency and lists every account, its type, its owner and its last use. (positive)
- [ ] After a valid erasure of a test person, the mapping and personal data are gone, and kept records show only the opaque identifier. (positive, edge)
- [ ] Account creation, change, disabling and deletion appear in the log with actor and time. (positive)
- [ ] Every exception exists only as a written, time-limited, approved entry in the register. (positive, edge)
- [ ] The actor inventory matches what a search of the code and configuration finds (every login path, job and integration). (edge)

## Evidence for audit

- The actor register: actor types, identifier formats, owners, creation and removal procedure.
- The list of accounts reviewed, with shared, default, seeded and test accounts removed, and the review dates.
- The identifier policy: format, issuing component, reuse rules (D4, D5), special values and their replacements (D9).
- A sample of audit records showing actor identifier, actor type and time, for a person, a job and an on-behalf action.
- A sample of tokens (decoded, test data) and a sample of addresses showing opaque identifiers only.
- A log search result for fake personal values, showing none in general logs, and a description of the restricted store under D12.
- The sanitizer field list and the test showing a new personal field is masked.
- The identity mapping design, the list of roles allowed to look up a person, and a sample of lookup log entries.
- Test results from the Verify section, including the negative and bypass tests.
- The decisions D1 to D21 and the answers given, plus the exception register.
- The compliance report from the last implementation step.