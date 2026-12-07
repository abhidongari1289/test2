# Control 15: Retain Logs for 12 Months (keep security and processing logs for a set period, safely, then remove them on schedule)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(c), Rule 6(1)(e), Rule 6(1)(f), Rule 8(3), and commencement under Rule 1(2)–(4). Also CERT-In Directions of 28 April 2022, directions (i) and (iv). These rows were verified against the official texts for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-50 to R-55. Re-check them before sign-off. Act Section 8(7), Rule 8 (erasure) and the breach provisions were not opened (R-57, R-58, TO VERIFY).
**Type:** Infra
**Bindings:** `logInventory`, `retentionPolicyStore`, `logStore`, `logArchive`, `logWriter`, `expiryJob`, `disposalRecordStore`, `holdRegistry`, `logAccessControl`, `integrityProtector`, `capacityAlertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 13 Enable CRUD logs, 14 Track failed attempts, 16 Forward logs to SIEM, 17 Enable delete pipeline, 09 Auto Logout (shared legal rows)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, with reasonable security safeguards (Act, Section 8(5)). Rule 6(1) includes logs and monitoring to detect unauthorised access (6(1)(c)), keeping those logs and the personal data for one year unless another law requires more (6(1)(e)), and security terms in contracts with processors (6(1)(f)). Rule 8(3) requires logs of processing to be kept for a minimum of one year from the date of processing. CERT-In requires logs of ICT systems to be kept securely for a rolling 180 days within Indian jurisdiction. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). Mapping a log to these clauses is an interpretation to confirm with legal advice. No standard read (NIST, OWASP, ASVS, CIS overview) gives a retention number; they ask only that one be set, documented, applied and then deleted on schedule.

What the control means in the app: Every place that holds logs is listed. Each kind of log has a written retention period, with its basis and an owner. The period is actually applied in each place, not only written in a document. Logs cannot be changed or removed early by ordinary users, by the application or by side effects such as cascades and reset actions. When the period ends, a scheduled and tested job removes the logs, writes a record of what it removed, and skips anything on legal hold. An auditor can see the inventory, the settings, a sample of the oldest retained entry, and the disposal records.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 10). The defaults are proposals, not decisions.

- **D1 The length of the period** (R-51, R-53, R-55). Options: 365 days / 12 calendar months / longer, set by sector or contract rules. Default if the team has no preference: 365 days minimum for every log class covered here, because one year is the longest legal minimum read and covers the 180-day CERT-In period. Check IRDAI guidance (TO VERIFY) before fixing it.
- **D2 Where the period starts** (R-53). Options: the log entry's own timestamp / the date of the processing it records. Default: the log entry's own timestamp, because it is always present and testable.
- **D3 Which logs are in scope** (R-03, R-51, R-53, R-55). Options: only security and audit logs / those plus operational application logs / everything including raw partner request logs. Default: security events, audit trails and access logs for the full period; operational and raw request logs only if a legal reason is recorded, otherwise a shorter period, because NIST warns that more data is not better and raw payloads add personal data.
- **D4 Ceiling after the minimum** (R-27, R-53). Options: no ceiling / ceiling of a fixed margin after the minimum (for example 90 days) / delete at the minimum. Default: a ceiling with a short margin, because Rule 8(3) says erase after the minimum unless another law requires more, and ASVS 14.2.7 (L3) asks for scheduled deletion.
- **D5 Personal data kept inside retained logs** (R-14, R-20, R-34). Options: mask or hash at write / keep but shorten that field's period / exclude. Default: mask or hash at write, because retaining raw values for a year multiplies exposure.
- **D6 Storage tiers and retrieval time** (R-10). Options: one searchable store / searchable for a short window then archive / searchable for the full period. Default: searchable for a short window (for example 90 days) then archive, with a stated retrieval time, because NIST separates short and long term storage and gives no numbers.
- **D7 How immutable** (R-06, R-07, R-22, R-31). Options: write-once storage / database permissions plus append-only tables / hash chain or signed digests. Default: append-only permissions plus periodic signed digests, because NIST and OWASP both ask for append-only and tamper detection, and none requires a specific product.
- **D8 Location** (R-55). Options: Indian region only / Indian region primary with copies elsewhere under contract. Default: Indian region for every copy, because it is the simplest to show and the legal position on copies is unclear.
- **D9 Local file logs** (R-05, R-11). Options: buffer only, central store is the retention copy / treated as a retention store. Default: buffer only, with short local retention and rotation, because hosts can be replaced.
- **D10 Disposal method and proof** (R-13, R-38, R-39, R-40, R-43). Options: delete rows or objects by job / drop whole partitions or archives / cryptographic erase of per-period keys. Default: drop whole partitions or archived objects, plus backups expiring on their own schedule, with a disposal record per run, because row-level deletion leaves copies and no source covers it.
- **D11 Legal hold** (R-09). Options: a register with named approver / ticket reference only. Default: a register with a named approver and a review date, because holds must be recorded and ended.
- **D12 Who sets the period once** (research notes, section 10 item 12). Options: this control sets it for all log classes / each logging control sets its own. Default: this control owns the table of periods, and controls 13, 14 and 16 refer to it.
- **D13 Target ASVS level** (R-16, R-25, R-27). Options: L2 / L3. Default: L2 plus the L3 automatic deletion row 14.2.7, because the legal text asks for erasure after the period.

## Rules

- Every place that stores logs (application, audit tables, cloud log service, files, archives, backups, forwarded copies, third parties) MUST be listed in a log inventory with content, owner, location and retention period. (R-16, R-19, R-25)
- Each log class MUST have a written retention period, its legal or policy basis and a named owner. (R-01, R-09, R-51, R-53)
- Logs covered by the DPDP safeguards MUST be kept for at least one year from the log entry's date (see D1, D2). (R-51, R-53)
- Logs MUST be kept within Indian jurisdiction for the whole period (see D8). (R-55)
- The retention setting in every store MUST be applied by configuration or code and MUST equal the documented value. (R-09, R-12)
- NEVER rely on a document alone to show a period: a store with no setting counts as keeping forever or deleting early. (R-09, R-12)
- Retention settings MUST be changeable only by named administrators, and every change MUST be audited. (R-08, R-15)
- File logs MUST rotate by time and by size, and rotated files MUST be archived or shipped before local removal. (R-05, R-10, R-11)
- Logging MUST NEVER stop silently when storage is full. (R-11)
- Storage thresholds (for example 80 and 90 percent) MUST raise an alert. (R-11, R-12, R-33)
- A failed log or audit write MUST be detected and alerted, and the business action MUST fail or be flagged, never pass unnoticed. (R-12, R-28, R-29, R-33)
- Retained logs MUST be protected against change and deletion by ordinary users and by the application itself. (R-06, R-22, R-31)
- NEVER delete or overwrite a log before the end of its period, including through cascades, soft-delete scopes, reset or cleanup actions. (R-06, R-13; judgement, research notes section 10 item 9)
- Retained logs MUST have integrity protection so that alteration can be detected. (R-07, R-31)
- Access to retained logs MUST be limited to named roles, and every access MUST be logged. (R-08, R-26)
- Log timestamps MUST be in UTC or carry an explicit offset, from synchronised clocks. (R-04, R-18, R-35, R-54)
- Each entry MUST carry enough metadata (time, origin, actor, action) to rebuild a timeline. (R-17)
- NEVER write secrets, keys, tokens or full credentials to logs. (R-14, R-34)
- Personal data in logs MUST be minimised, masked or hashed according to its protection level (see D5). (R-14, R-20, R-24)
- Log data MUST be encoded so that injected text cannot forge entries. (R-21, R-31)
- Logs past their period MUST be removed by a scheduled job, never by hand, unless a hold applies. (R-13, R-27, R-53)
- The expiry job MUST be tested with entries just inside and just outside the period. (R-44)
- Each expiry run MUST write a disposal record: date, store, range, count, method, approver. (R-42, R-43)
- Disposal MUST cover all copies, including archives, backups and forwarded copies, with a stated schedule for each. (R-13, R-39, R-40)
- NEVER trust cryptographic erase where the keys are backed up or escrowed. (R-39)
- A legal hold MUST stop expiry for the held logs, MUST be recorded with an approver, and MUST be reviewed and ended. (R-09)
- Third parties that store logs MUST be bound by contract to the retention, location and protection rules. (R-51)
- The inventory, periods and holds MUST be reviewed at least once a year and after any new log store is added. (R-15, R-45)

## Implementation steps

1. Build the `logInventory`: list every log store, its content, owner, location and current setting. Use Stage 2 and 3 of this folder as the starting list.
2. Fill the retention table in `retentionPolicyStore` from the decisions D1 to D4, D12.
3. Apply the setting in each store (cloud log service retention, file rotation, table partitions or expiry fields) and record the applied value next to the documented one.
4. Configure rotation and archiving for file logs; route a central copy through `logStore` and `logArchive` (see D6, D9).
5. Put `logAccessControl` and `integrityProtector` in place per D7; remove delete rights for the application on audit tables.
6. Find and close early-deletion paths (cascades, soft deletes, reset or cleanup actions that touch log rows).
7. Add `capacityAlertSink` alerts for storage thresholds, failed writes and a setting that differs from the documented value.
8. Write the `expiryJob`, the `disposalRecordStore` and the `holdRegistry`; schedule the job and test it on sample data.
9. Add contract clauses and a check for every third party that stores logs.
10. Add the yearly review to the process calendar.

## Deliverable

A retention register, the applied settings, an expiry job and a disposal record. Skeleton of the register (technology independent):

```yaml
# log-retention-register
- store: <name>
  content: <what is logged>
  owner: <role>
  location: <region>
  period_days: <number from D1>
  basis: <rule or policy id>
  applied_setting: <value as configured>
  protection: <append-only | write-once | digests>
  access_roles: [<roles>]
  expiry: <job name and schedule>
  hold_registry_ref: <id or none>
  last_reviewed: <date>
disposal_record:
  - date: <date>
    store: <name>
    range: <from-to>
    count: <number>
    method: <partition drop | object delete | key destroy>
    approver: <name>
```

## Verify

- [ ] The inventory lists every store found in the codebase and infrastructure review, and none is unowned. (R-16)
- [ ] Each store's applied setting equals the register value. (R-09)
- [ ] The oldest entry in each store is at least as old as the period, or the store is newer than the period. (R-51, R-53)
- [ ] A test entry just inside the period survives the expiry job; one just outside is removed and recorded. (R-44)
- [ ] An ordinary user and the application account cannot update or delete retained log rows. (R-06, R-22)
- [ ] Running a reset, delete or cascade action leaves log rows intact. (R-06)
- [ ] An alteration of a stored log or digest is detected. (R-07)
- [ ] A full-storage test raises an alert and does not stop logging silently. (R-11)
- [ ] A forced failed audit write raises an alert. (R-28, R-33)
- [ ] Timestamps show UTC or an offset and clocks agree across hosts. (R-18, R-54)
- [ ] No secret appears in a sample of recent entries. (R-34)
- [ ] An item on hold is skipped by the expiry job. (R-09)
- [ ] Backups and archives carry an expiry that matches the register. (R-40)
- [ ] Every third party that stores logs has a signed clause. (R-51)

## Evidence for audit

- The retention register and its review dates.
- Screenshots or exports of the applied setting in each store.
- A sample showing the oldest retained entry per store.
- The expiry job configuration and test results.
- Disposal records for at least one run, and the hold register.
- Access control lists for retained logs and a sample of the access log.
- Alert rules and one test alert for capacity and failed writes.
- Signed contract clauses for third-party log stores.
- Notes on the decisions D1 to D13 and who approved them.
