# Control 05: Remove Unnecessary Fields (collect, keep, show and send only the data a stated purpose needs)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(a), 6(1)(b), 6(1)(c), 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control and carried into `04-research-notes.md` here as R-57 to R-60. **The Act's provisions on lawful purpose, notice, consent limited to necessary data, and erasure were not read (R-62 to R-65, TO VERIFY).** Rules marked "legal basis TO VERIFY" below depend on them. Re-check everything against the official text before sign-off.
**Type:** Feature
**Bindings:** `dataInventoryRegistry`, `purposeRegister`, `fieldAllowListRegistry`, `responseShaper`, `inputBinder`, `exportBuilder`, `outboundPayloadMapper`, `snapshotStore`, `logSanitizer`, `retentionJob`, `schemaMigrationRunner`, `testDataGenerator` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 07 Implement Role-Based Access, 08 Unique IDs Only, 13 Enable CRUD Logs, 15 Retain Logs for 12 Months, 17 Enable Delete Pipeline, 18 Allow User Corrections

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control with reasonable security safeguards (Act, Section 8(5)); Rule 6(1) lists minimum safeguards that include masking or obfuscation (6(1)(a)), access control (6(1)(b)) and visibility of access through logs (6(1)(c)); Rule 8(3) requires logs of processing to be kept at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The text on processing only for a lawful purpose, on notice and on erasure when the purpose is served has **not been read** and is TO VERIFY. This control reflects the widely used data minimisation principle (collect and keep only what a stated purpose needs, found in NIST SP 800-122, the NIST Privacy Framework, OECD guidance and NIST SP 800-53); mapping it to specific Indian provisions is an interpretation to confirm with legal advice.

What the control means in the app: Every personal-data field has a written purpose, a place, a recipient list and a retention period in one inventory. A field with no purpose does not exist. Forms and imports ask only for inventoried fields. Responses, exports, logs and partner payloads each carry an explicit list of fields, not whole records. Input accepts only listed writable fields. Stored copies of submissions and raw partner responses are reduced and expire. Test and analytics data do not use real personal data. New fields cannot be released without a review. An auditor can see the inventory, the field lists, the tests and the removal records.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 15). The defaults are proposals, not decisions.

- **D1 Who decides "necessary"** (R-39, R-34, J-01). Options: product owner and legal sign off each field against a written purpose / security team decides alone. Default if the team has no preference: product owner and legal sign off, because no source lists necessary fields and the choice is a business and legal one.
- **D2 Target ASVS level** (R-01 to R-10, J-02). Options: L1 / L2 / L3. Default if the team has no preference: L2, because most field-related rows are L2 and L3 rows (minimum sensitive data in UI, deleting outdated data) can be adopted later.
- **D3 Allow list or block list for generic endpoints** (R-23, J-03). Options: allow list per entity / block list plus review / explicit response shapes only. Default if the team has no preference: an allow list per entity, with explicit response shapes for sensitive ones, because block lists miss new fields.
- **D4 Masking or removal** (R-03, R-58, J-04). Options: remove the field unless needed / mask where needed for display / both. Default if the team has no preference: remove first, mask only where a screen has a stated need, because masking leaves the field in place.
- **D5 Fields of doubtful necessity** (J-05, R-66 TO VERIFY). Options for each sensitive field (salary, family status, government ID, personal-interest data): keep with a written purpose / remove / make optional with consent. Default if the team has no preference: remove or make optional unless a written purpose and any legal requirement are produced, because the sources say a field with no current purpose should not be collected.
- **D6 Stored request snapshots and raw partner responses** (R-28, R-39, R-59, J-06). Options: do not store / keep a reduced copy for a set period / keep in full as a processing log for one year. Default if the team has no preference: keep a reduced copy with a set expiry, because full copies duplicate data, and confirm with legal whether a snapshot counts as a log of processing under Rule 8(3).
- **D7 Test and analytics data** (R-27, R-40, J-07). Options: synthetic data / de-identified copies with the code table held separately / real data with written approval. Default if the team has no preference: synthetic data, because SP 800-53 names it as the preferred technique.
- **D8 Consent granularity** (R-32, R-64 TO VERIFY, J-08). Options: per purpose / per field group / settle after the Act's consent text is read. Default if the team has no preference: per purpose, and settle after the text is read, because the legal rows are unread.
- **D9 Use of GDPR as a comparator** (R-50 to R-53, J-09). Options: informative only / not used. Default if the team has no preference: informative only and not cited in audit evidence, because the digest used a non-official site and GDPR is not Indian law.
- **D10 CWE mapping set** (section 11 of the notes, J-10). Options: 359, 201, 212, 915 / add 213 / use 200. Default if the team has no preference: 359, 201, 212, 915, because CWE-200 is discouraged and CWE-213 is considered for deprecation.
- **D11 Partner payload fields** (R-08, R-49, R-66 TO VERIFY, J-12). Options: send only fields the partner contract requires / negotiate a smaller schema / send all with written approval. Default if the team has no preference: only contract-required fields, because partners should not receive more than needed.
- **D12 Review gate for new fields** (R-33, R-34). Options: required review before release / review only for personal data / none. Default if the team has no preference: review for every new or changed personal-data field, because the inventory is only useful if it stays current.
- **D13 Retention periods per field** (R-05, R-07, R-35). Options: set per field in the inventory / one period per data class. Default if the team has no preference: per data class, overridden per field where a law requires more, because it is simpler to maintain.
- **D14 Boundary with other controls** (J-13). Options: this control owns which fields exist and travel, while logging, erasure, corrections and roles own timing, access and records / each control keeps its own field rules. Default if the team has no preference: the first, because each rule should have one owner.
- **D15 Unused columns** (R-14, R-28). Options: drop after a verified backup and release / keep but stop using / archive. Default if the team has no preference: drop after a verified backup and release, with the removal recorded, because unused columns are still data held.

## Rules

**Inventory and purpose**
- Every personal-data field MUST have an entry in the field inventory with purpose, storage location, who can read it, recipients, and retention. (R-04, R-05, R-33, R-46; see D13)
- Every field MUST have a written purpose, and a field with no purpose MUST be removed. (R-39, R-34, R-30; legal basis TO VERIFY, R-62 to R-64; see D1)
- Each purpose MUST be written in plain words and be consistent with the notice shown to the person. (R-30, R-47, R-48; legal basis TO VERIFY, R-63)
- A field flagged doubtful MUST be decided under D5 and the decision recorded. (R-39; see D5)

**Collection**
- Forms, imports and integrations MUST collect only fields present in the inventory. (R-39, R-47, R-26)
- Optional fields MUST be marked optional and MUST NEVER block the main task. (R-47; legal basis TO VERIFY, R-64)
- The system MUST NEVER ask again for data it already holds for the same purpose. (R-39; derived)
- Consent, where used, MUST name the purpose and be given before collection. (R-32; legal basis TO VERIFY, R-64; see D8)

**Input**
- Input binding MUST accept only fields on the writable allow list for that operation. (R-02, R-17, R-21, R-22)
- Input binding MUST NEVER bind client input directly onto a stored object. (R-20, R-21)
- A block list MUST NEVER be the only protection for writable fields. (R-23)
- A field allow list MUST NEVER be treated as an authorisation check. (R-24)
- Unknown input fields MUST be rejected or dropped by a documented rule. (R-17; derived)

**Responses and exports**
- Every response MUST return an explicit list of fields chosen for that caller and purpose. (R-01, R-15, R-18, R-10)
- A response MUST NEVER be produced by serialising a whole stored record. (R-16, R-23)
- Generic list or lookup endpoints MUST use an allow list of columns per entity. (R-23; see D3)
- Sensitive fields MUST be returned only to callers with explicit permission to that field. (R-10, R-09)
- Where a screen needs only a part of a value, the response MUST NOT carry the full value. (R-03; see D4)
- Exports and reports MUST use their own field lists, reviewed separately from screens. (R-01, R-03)
- Sensitive values MUST NEVER appear in URLs or query strings. (R-12)

**Storage and snapshots**
- Copies of submitted payloads and raw partner responses MUST be reduced to inventoried fields or not stored. (R-28, R-39; see D6)
- Every stored copy MUST have a retention period and MUST be deleted when it ends. (R-07, R-28, R-35, R-45; see D6, D13; legal basis for erasure TO VERIFY, R-65)
- Unused columns and fields MUST be removed after a verified backup and the removal recorded. (R-14, R-07; see D15)
- Sensitive data MUST NEVER be kept in browser storage except session tokens. (R-13)

**Logs and errors**
- Logs MUST NEVER contain full request or response payloads or whole records. (R-11, R-44, CWE-779)
- Logs MUST NEVER contain fields the inventory marks as not loggable, and direct identifiers MUST be replaced by opaque IDs. (R-11, R-41; see control 08)
- Error messages MUST NEVER include submitted personal data. (R-11; `05-enable-crud-logs` R-06)

**Third parties and internal calls**
- Every outbound payload MUST be built from a field list agreed with the recipient. (R-08, R-49; see D11)
- An outbound payload MUST NEVER contain a whole record. (R-49, CWE-201)
- Calls between internal services MUST send only the fields the callee needs. (R-26; derived)

**Test and analytics**
- Test, training and analytics environments MUST NEVER hold real personal data unless D7 records an approval. (R-27, R-40; see D7)
- De-identified data MUST keep its code table in a separate system with restricted access. (R-40)

**Change control**
- A new or changed personal-data field MUST pass the review in D12 before release. (R-33, R-34; see D12)
- Each removal or addition MUST update the inventory in the same release. (R-33, R-05)
- Automated tests MUST compare responses and payloads with their field lists and fail the build on extra fields. (R-19, R-55)

**Security and legal**
- Fields kept MUST still receive the safeguards of Rule 6(1) (encryption or masking, access control, logs). (R-57, R-58)
- Logs of processing MUST be kept for at least one year; reducing log content MUST NEVER shorten that period. (R-59, R-61)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks, how forms, imports and integrations bring data in, the data model and every personal-data field, how responses are built (explicit lists or whole records, generic endpoints), exports and reports, where full payloads or snapshots are stored or logged, outbound partner payloads, test and analytics data sources, unused columns, any existing masking, and whether any inventory or purpose list exists. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **field inventory** in `dataInventoryRegistry`: every personal-data field with location, readers, recipients and retention.
3. Write a **purpose** for each field in `purposeRegister` with the owner who signed it off (D1). Mark fields with no purpose or doubtful purpose (D5).
4. Decide each doubtful field: keep with purpose, make optional, or remove (D5). Record the decisions.
5. Build field lists in `fieldAllowListRegistry`: one for each response, export, outbound payload and writable input (D3).
6. Apply response lists through `responseShaper`; replace whole-record serialisation and generic selection with allow lists.
7. Apply writable lists through `inputBinder` and reject or drop unknown fields.
8. Build or change `exportBuilder` and `outboundPayloadMapper` to use their own lists (D11).
9. Reduce what `snapshotStore` holds, set expiry, and add the cleanup job in `retentionJob` (D6, D13).
10. Remove fields from forms and imports that failed the purpose check, and remove unused columns through `schemaMigrationRunner` after a verified backup (D15).
11. Clean log output through `logSanitizer`: no payloads, no direct identifiers.
12. Replace real data in test and analytics with `testDataGenerator` output (D7).
13. Add the release review for new fields (D12) and tests that compare responses and payloads with their lists.
14. Turn each line under "Verify" into an automated or manual test.
15. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D15 and a list of rules marked "pending decision" or "legal basis TO VERIFY". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// Each response has its own explicit field list. Whole records are never serialised.
const ORDER_SUMMARY_FIELDS = ["id", "status", "createdAt"] as const;

function toOrderSummary(row: OrderRow) {
  return pick(row, ORDER_SUMMARY_FIELDS);          // only listed fields leave the service
}

// Writable fields are an allow list, bound to a dedicated input object.
const PROFILE_WRITABLE = ["displayName", "preferredLanguage"] as const;

function bindProfileUpdate(body: Record<string, unknown>) {
  const unknown = Object.keys(body).filter(k => !PROFILE_WRITABLE.includes(k as any));
  if (unknown.length) throw badRequest("Unknown fields");   // or drop by documented rule
  return pick(body, PROFILE_WRITABLE);
}

// Partner payload built from the agreed field list.
function toPartnerPayload(claim: ClaimRow) {
  return { claimId: claim.id, amount: claim.amount, policyRef: claim.policyRef };
}

// Logs carry opaque IDs and counts, never payloads.
log.info({ event: "claim.submitted", claimId: claim.id, fieldCount: Object.keys(dto).length });
```

## Bad pattern

```typescript
// BAD: the whole stored record is returned, including fields the screen never shows.
return repository.findOne(id);                          // BAD: new columns leak automatically

// BAD: a block list of a few columns is the only protection.
const hidden = ["password", "createdAt"];
return omit(row, hidden);                               // BAD: every other column is returned

// BAD: client input is bound straight onto the stored object.
Object.assign(user, req.body);                          // BAD: caller can set role, status, salary

// BAD: the full submitted payload is stored "for later" and never expires.
await jobs.save({ sourcePayload: { dto } });            // BAD: duplicate of all submitted fields

// BAD: the whole record goes to a partner because the schema allows it.
await partner.send(employeeRecord);                     // BAD: salary and family data included

// BAD: the payload is written to the log.
log.info("claim payload", JSON.stringify(dto));         // BAD: personal data in logs

// BAD: a field is collected "in case it is useful later".
form.add("favouriteRestaurant");                        // BAD: no written purpose

// BAD: masking is treated as removal.
return { ...row, salary: mask(row.salary) };            // BAD: field still travels and is still stored
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data.

- [ ] The field inventory lists every personal-data field found by searching the data model, each with purpose, readers, recipients and retention. (positive, edge)
- [ ] A field with no written purpose does not appear in any form, import, response, export or stored table. (negative)
- [ ] Each response returned to a test caller contains only the fields on its list, compared field by field. (positive)
- [ ] Adding a new column to a stored record does not change any response. (negative, edge)
- [ ] A generic list endpoint returns only allow-listed columns for every entity reachable through it. (negative)
- [ ] A low-privilege caller does not receive fields that an administrator receives. (negative)
- [ ] An unauthenticated request receives no personal fields. (negative)
- [ ] Another user's object does not return personal fields to the caller. (negative)
- [ ] Sending extra fields (role, status, salary) in a write request does not change them and is rejected or dropped as documented. (negative)
- [ ] A write request containing only allowed fields succeeds. (positive)
- [ ] An export contains only the fields on the export list, and a response field is not assumed to be in it. (positive, negative)
- [ ] No sensitive value appears in a URL, query string or browser storage. (negative)
- [ ] A stored copy of a submission holds only inventoried fields and has an expiry; after the expiry it is gone. (positive, edge)
- [ ] Raw partner responses follow the retention decision in D6. (positive)
- [ ] Log lines for a submission contain no payload, no whole record, no direct identifier and no personal data in error messages. (negative)
- [ ] An outbound partner payload matches the agreed field list exactly. (positive)
- [ ] An internal service call carries only the fields the callee needs. (negative)
- [ ] Test and analytics environments contain no real personal data, or the approval from D7 exists. (negative)
- [ ] A removed field no longer exists in forms, responses, storage or exports, and old clients that still send it get a documented answer. (negative, edge)
- [ ] A release that adds a personal-data field without an inventory entry fails the review or the build. (negative)
- [ ] The tests that compare responses with field lists fail when an extra field is added. (negative)
- [ ] Logs of processing are still kept for the required period after content was reduced. (positive)
- [ ] Optional fields can be left empty and the main task still completes. (positive, edge)

## Evidence for audit

- The field inventory with purpose, readers, recipients, retention and the sign-off owner for each field.
- The recorded answers to D1 to D15 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The decision record for each doubtful field (kept, optional or removed) with the written purpose or the removal date.
- The field lists for responses, exports, outbound payloads and writable input.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with sample requests and responses (secrets and personal data removed).
- A before and after sample of one response, one export and one partner payload showing removed fields.
- The retention settings and a sample showing an expired copy removed.
- A sample of log lines showing no payloads or direct identifiers.
- The migration record for dropped columns and the backup confirmation.
- The review checklist for new fields and one completed example.
- The legal confirmation for rules marked "legal basis TO VERIFY".

## Assumptions

- A-01. The team can name an owner who signs off each field's purpose.
- A-02. The product has a defined set of purposes, or can write one.
- A-03. The data model and API can be searched to list every personal-data field.
- A-04. Partner contracts or schemas can be read to find the fields a partner requires.
- A-05. Changing response shapes will be coordinated with clients, since removing a field can break them.
- A-06. Removing a stored column needs a verified backup and a release plan; both are available.
- A-07. The Act's provisions on purpose, notice, consent and erasure have not been read; rules marked "legal basis TO VERIFY" assume they support minimisation.
- A-08. Whether a stored snapshot counts as a log of processing under Rule 8(3) is unknown and needs legal advice.
- A-09. Related controls (07, 08, 13, 15, 17, 18) own access, identifiers, logging, retention, erasure and corrections as described in D14; control numbers other than 05 were given by Leela.
- A-10. Insurance or HR rules may require some fields (R-66, TO VERIFY); such fields stay with a written reference to the rule.
- A-11. GDPR rows are informative only and not part of the evidence.
