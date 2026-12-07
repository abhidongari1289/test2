# Control 16: Forward Logs to a SIEM

**DPDP:** Reasonable security safeguards (Act s.8(5)); Rule 6(1)(c) logs, monitoring and review to detect and investigate unauthorised access; Rule 6(1)(e) and Rule 8(3) one-year retention (R-61 to R-64, carried over from the Auto Logout research, re-check against the official text; breach and processor rows R-69, R-70 are TO VERIFY). CERT-In 2022 directions (i) clock sync and (iv) 180 days within India (R-66, R-67).
**Type:** Feature
**Bindings:** (proposed, to be resolved in step 1)
- `logEmitter`: the logging component every service uses to write records
- `redactionFilter`: removes or masks secrets and personal data from a record
- `logShipper`: the component (library, agent or sidecar) that sends records off the source
- `centralLogStore`: the separate system that receives, stores and analyses records (the SIEM)
- `bufferStore`: the local queue that holds records while the store is unreachable
- `alertSink`: where alerts about detections and pipeline failures go
- `clockSource`: the authoritative time source for all senders
- `logInventory`: the document listing every log source, format, destination, retention and owner

**Related controls:** 13 Enable CRUD logs (what events are produced); 14 Track failed attempts (which events must reach the SIEM); 15 Retain logs for 12 months (retention of the forwarded copy); 17 Enable delete pipeline (erasure of forwarded personal data); 09 Auto Logout (session events); 11 OAuth2/Token protection (tokens never logged); 12 Enable rate limits (refusals are logged and forwarded).

---

## Requirement

Security-relevant log records from every application component, and from the audit trail kept in databases, are sent promptly and securely to a logically separate central system where they are stored, protected from alteration, correlated and used to raise alerts. Records are structured, time-stamped from a synchronised clock, free of secrets and unneeded personal data, and cannot be forged through user-supplied values. If the central system is unreachable, no record is lost silently and an alert is raised. The loss of forwarding from any source is itself detected. (R-13, R-59, R-62)

---

## Decide before building

Ask the lead for each item below. If no answer comes, use the default and record it in the compliance report. Items marked "TO VERIFY" depend on a source not yet confirmed.

| # | Decision | Options | Default and reason |
|---|----------|---------|--------------------|
| D1 | Which log categories are forwarded | (a) security events only; (b) security events plus audit trail plus access logs; (c) everything | (b). Sources require security events and access control failures (R-07 to R-10, R-56) and the audit trail (R-57); "everything" raises cost and exposure (R-21, R-39). No source gives a mandatory list (notes item 1) |
| D2 | Where forwarded logs may be stored | (a) in India only; (b) any region; (c) in India for the copy used for CERT-In, any region for analysis | (a). CERT-In (iv) requires logs within Indian jurisdiction (R-67); DPDP location rows are TO VERIFY |
| D3 | Who operates the central store | (a) own team; (b) a hosted provider under contract; (c) a separate security team | (c) where one exists, otherwise (a). Separate operators support separation of duties (R-19). If (b), a processor contract is needed (R-70, TO VERIFY) |
| D4 | Where redaction happens | (a) at the source, before sending; (b) at the store; (c) both | (c). Source redaction is the safe baseline (R-06, R-38, R-54); a store-side filter catches misses. Raw identifiers needed for correlation are a stated exception, per field |
| D5 | May the forwarded copy contain personal data | (a) never; (b) only listed fields (for example user id, client address); (c) yes | (b). Logs need identifiers to be useful (R-02, R-20); the field list is documented and covered by D2 and D10 (R-16, R-17) |
| D6 | Delivery behaviour when the store is unreachable | (a) buffer locally, retry, keep serving; (b) drop and count; (c) block or fail closed for security-critical events; (d) a mix by event type | (d): buffer and retry for all events, with fail-closed handling only for a short list of security-critical actions chosen by the lead. NIST calls stopping logging an unacceptable default (R-33); OWASP says fail closed (R-58); ASVS wants safe operation (R-14, R-15). Sources conflict (notes item 4) |
| D7 | Buffer size and expiry | A size and age limit for the local queue and what happens at the limit | A bounded disk-backed queue sized for one day of peak volume, alert at 80 percent, never discard silently (R-33, R-39) |
| D8 | Transport | (a) syslog over TLS (RFC 5425); (b) HTTPS to a collector API; (c) a vendor agent protocol; (d) plain TCP or UDP | (a) or (b). Plain TCP and UDP are not allowed outside a closed, provisioned management network (R-44, R-50, R-51) |
| D9 | Minimum TLS version and peer authentication | TLS 1.2 or 1.3; server authentication only or mutual | TLS 1.2 minimum with 1.3 preferred, mutual certificate authentication where the receiver supports it (R-46, R-47, R-48). RFC details to re-check (notes item 5) |
| D10 | Direct from the application or through an agent | (a) library in each service; (b) node or sidecar agent; (c) both | (b) where infrastructure allows, because delivery is then independent of the application's health; (a) for components without an agent (R-35, notes item 6) |
| D11 | Common format | JSON lines; syslog structured data; a vendor schema | JSON lines with a fixed field set (D12), one per record, mapped by the collector to the SIEM schema (R-05, R-42) |
| D12 | Mandatory fields | The minimum field list for every record | UTC timestamp with offset, severity, source name, host, environment, correlation id, event name, outcome, user id where known, client address where known, message (R-02, R-03, R-20, R-52) |
| D13 | Event naming | A fixed event name vocabulary or free text | A fixed vocabulary modelled on prefix_eventtype names (R-52, R-53) |
| D14 | Time standard | Which clock source and format | UTC, RFC 3339 style timestamps, synchronised to the source required by CERT-In (NIC or NPL or traceable) (R-03, R-22, R-41, R-66) |
| D15 | Audit-trail tables | (a) export rows through a connector; (b) emit an event beside each row written; (c) not forwarded | (b), with before and after values excluded or masked unless the lead permits them (R-57, R-19, notes item 9) |
| D16 | Caller-supplied identifiers (such as a correlation id) | Trust as received; validate and replace; accept only from internal callers | Validate against a fixed pattern and length, and replace when invalid or when the caller is external (R-11, R-43) |
| D17 | Infrastructure sources | Whether this control owns cluster, gateway, load balancer and database audit logs | Include them in the inventory and name an owner for each; build the forwarding for application sources first (notes item 17) |
| D18 | Retention of the forwarded copy | Same as source, longer, or per category | At least the legal minimum (one year; 180 days in India) and no less than the source retention in control 15 (R-63, R-64, R-67). The technical sources give no number |
| D19 | Integrity and administration of the store | Append-only and separate administrators, signed batches, periodic digests | Append-only for application teams, administration by a separate role, access to the store itself logged (R-12, R-19, R-30, R-31) |
| D20 | Alert use cases and thresholds | Which detections and how fast | A starter set: repeated authentication failures, access control failures, rate-limit refusals, privileged actions, logging disabled, forwarding silent for a set time. Thresholds set by the lead (R-34, R-36, R-53, R-58) |
| D21 | Pipeline failure alerting | How soon a silent source raises an alert | A source silent for more than twice its normal maximum interval, or any failed delivery above a set count, alerts the on-call owner (R-36) |
| D22 | Which SIEM product | Open choice | Out of scope for this card. The card is product-neutral (notes item 18) |
| D23 | Level to meet | ASVS L2 or L3 for logging | L2 (R-01 to R-17). Raise to L3 only if the lead requires it |
| D24 | Exception process | Who may approve a source that cannot forward | A named owner, a time limit, a compensating control and an entry in the inventory |

---

## Rules

### Inventory and scope
1. MUST keep an inventory listing every log source, its format, destination, retention period, owner and access controls. (R-01, R-40)
2. MUST send logs only to destinations listed in the inventory. (R-04)
3. MUST cover every component, in every language and framework, with a forwarded log path or a recorded exception. (R-01, R-04, R-40)
4. MUST forward the categories decided in D1, including security events, access control failures and audit-trail events. (R-07 to R-10, R-56, R-57, R-62)
5. MUST NOT depend on local files, console output or a single cloud log group as the only copy of a security record. (R-13, R-29, R-55)

### Format and content
6. MUST write each record as a structured, machine-readable entry in the common format. (R-05, R-57)
7. MUST include the mandatory fields of D12 in every record. (R-02, R-20)
8. MUST use UTC or an explicit offset in every timestamp. (R-03, R-41)
9. MUST synchronise every sender's clock with the authoritative source. (R-22, R-66)
10. MUST use the event name vocabulary of D13 for security events. (R-52, R-53)
11. MUST carry a correlation id across services so one request can be followed end to end. (R-02, R-35)
12. MUST record the outcome of every security-control decision, including refusals and failures. (R-09, R-10, R-56)

### Protection of content
13. NEVER write secrets, credentials, tokens, keys or payment details to a log record. (R-06, R-54)
14. MUST remove or mask personal data not on the approved field list before a record leaves the source. (R-06, R-17, R-38)
15. MUST encode every logged value so that a line break or control character cannot create, split or hide another record. (R-11, R-43, R-57)
16. MUST validate caller-supplied identifiers before logging or propagating them. (R-11, R-43)
17. NEVER log a value that carries a secret in a request address, query string or header without masking it. (R-06, R-54)
18. MUST put important fields early in the record and bound the size of user-supplied values. (R-43)

### Transport
19. MUST send logs over an encrypted channel. (R-13, R-26, R-44)
20. MUST authenticate the receiver, and SHOULD authenticate the sender with certificates where supported. (R-47, R-48)
21. MUST use TLS 1.2 or higher with strong cipher suites. (R-46)
22. NEVER use plain UDP or plain TCP for security logs outside an isolated, provisioned management network. (R-44, R-50, R-51)
23. MUST NOT send valuable data to an unauthenticated receiver. (R-48)
24. MUST restrict which hosts may send to the collector. (R-24, R-45)

### Delivery and failure
25. MUST buffer records locally when the central store is unreachable, with a bounded queue. (R-25, R-29, R-33)
26. NEVER discard a record silently; any drop MUST be counted and alerted. (R-15, R-36, R-58)
27. MUST define and document the behaviour for collector outage, including which events fail closed. (R-14, R-15, R-58)
28. MUST keep the application operating securely when the collector fails, within the behaviour defined in rule 27. (R-14)
29. MUST keep a second copy of key security events at the source until delivery is confirmed. (R-29)
30. MUST limit local log files by size and rotation and alert at fill thresholds. (R-33, R-39)
31. MUST NOT let logging volume degrade service; the volume budget MUST be documented. (R-21, R-39)

### Central store
32. MUST store forwarded logs in a system logically separate from the systems they describe. (R-13, R-19)
33. MUST restrict read access and prohibit modification or deletion by the teams that operate the sources. (R-12, R-30, R-31)
34. MUST log access to and administration of the central store. (R-31)
35. MUST protect stored logs from alteration, using append-only storage or integrity checks. (R-12, R-30, R-57)
36. MUST keep the forwarded copy at least for the retention decided in D18. (R-32, R-63, R-64, R-67)
37. MUST store the forwarded copy within India where D2 requires it. (R-67)
38. MUST have a processor contract in place if a hosted provider receives personal data. (R-70, TO VERIFY)

### Detection and monitoring
39. MUST define alert use cases and a response owner for each. (R-34, R-58)
40. MUST raise an alert when a source stops sending, when delivery fails repeatedly and when logging is disabled. (R-36, R-53, R-58)
41. MUST review pipeline health (volume, lag, drops, silent sources) on a schedule. (R-36)
42. MUST test the forwarding path, including collector outage and attempted forgery, before release and periodically. (R-36)

### Governance
43. MUST document the policy for generation, transmission, storage, disposal and analysis of logs, separating mandatory from recommended items. (R-18, R-23, R-32, R-37)
44. MUST record any exception with owner, reason, time limit and compensating control. (R-40)
45. MUST dispose of forwarded logs at the end of retention, including backups, in line with control 17. (R-37)

---

## Implementation steps

1. **Inspect the target project.** Report the languages, frameworks, logging libraries, transports, deployment platform and any existing agents or forwarders. Resolve each binding (`logEmitter`, `redactionFilter`, `logShipper`, `centralLogStore`, `bufferStore`, `alertSink`, `clockSource`, `logInventory`) to a concrete component. Ask the decisions D1 to D24 and record the answers.
2. **Build the inventory.** List every source (application, gateway, audit tables, database, infrastructure) with format, destination, retention, owner and access.
3. **Define the schema.** Fix the mandatory fields, event vocabulary, time format and size limits (D11 to D14).
4. **Unify the emitter.** Route every component through one `logEmitter` per language that writes the structured format and carries the correlation id.
5. **Harden inputs.** Validate caller-supplied identifiers and encode every logged value (D16).
6. **Apply redaction.** Run the `redactionFilter` in the emitter, with an allow-list of personal data fields (D4, D5). Add a test set of secrets and personal data samples.
7. **Close the audit-trail gap.** Add events beside audit rows, or an export, per D15.
8. **Set up the transport.** Configure the `logShipper` with TLS, certificate authentication and restricted senders (D8, D9, D10).
9. **Add buffering.** Add a bounded `bufferStore`, retry with back-off and drop counters (D6, D7).
10. **Prepare the central store.** Create the separate store with access control, append-only behaviour, retention and location per D2, D3, D18, D19.
11. **Synchronise time.** Configure every host and container to the `clockSource` and check drift (D14).
12. **Create alerts.** Implement detection use cases and pipeline-health alerts, routed to the `alertSink`, with owners (D20, D21).
13. **Test.** Run the Verify checks, including collector outage, forged identifiers, redaction and tamper attempts.
14. **Compliance report.** Produce a table of rule, status (pass, fail, exception, not applicable), and file or configuration location for each rule, plus the answers to D1 to D24 and open exceptions.

---

## Correct pattern

```ts
// Emit one structured record per event; values are data, never format strings.
function emit(event: string, outcome: "success" | "failure", ctx: Context, extra: Record<string, unknown> = {}) {
  const record = {
    ts: new Date().toISOString(),        // UTC, explicit offset
    level: outcome === "failure" ? "WARN" : "INFO",
    source: SERVICE_NAME,
    host: HOST_ID,
    env: ENVIRONMENT,
    correlationId: validCorrelationId(ctx.incomingId) ?? newId(),
    event,                               // from the fixed vocabulary
    outcome,
    userId: ctx.userId ?? null,
    clientAddress: ctx.clientAddress ?? null,
    ...redact(extra),                    // allow-list, mask secrets and personal data
  };
  // JSON serialisation encodes line breaks and control characters.
  shipper.send(JSON.stringify(record));  // bounded buffer, retry, drop counter
}

function validCorrelationId(v?: string) {
  return v && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : undefined;
}
```

Shipper: TLS 1.2 or higher, certificate authentication, bounded disk-backed queue, retry with back-off, a counter for every drop, and an alert when the counter or the queue depth passes its limit.

## Bad pattern

```ts
// Free text, caller value pasted in, no buffering, errors swallowed.
logger.info(`[${req.headers["x-trace-id"]}] user ${user.email} token ${token} ${req.url}`);
sendToCollector(line).catch(() => {});   // lost silently
```

General mistakes shown: a free-text line with no fixed fields; a caller-supplied value written unvalidated (can inject a line break and a fake record); a secret and personal data in the message; the full address including its query string; plain transport; delivery errors ignored; no record kept anywhere else.

---

## Verify

**Positive**
- A login success, a login failure, an access-control refusal and an audit-trail change each appear in the central store within the agreed delay with all mandatory fields.
- Every record carries a UTC timestamp, and timestamps from different sources line up within the allowed drift.
- One request can be followed across services by its correlation id in the central store.
- The central store is in the region decided in D2.
- A detection use case fires on a simulated repeat of failed logins.

**Negative**
- Records containing a test secret, token or card number reach the store with the value removed or masked.
- A caller-supplied correlation id containing a line break, quotes or a very long string is replaced or encoded and creates no extra record.
- A connection to the collector without a valid certificate or with TLS below the minimum is refused.
- An unlisted host cannot send records to the collector.
- A source team account cannot modify or delete stored records.
- Plain UDP or TCP to the collector port fails.

**Edge**
- With the collector down for the maximum tested outage, records are buffered and arrive in order after recovery with none missing; the buffer alert fires at its threshold.
- When the buffer limit is reached, drops are counted and alerted, never silent.
- Stopping a source raises a silent-source alert within the agreed time.
- Disabling logging on a source raises an alert and an event.
- A very large or malformed message is truncated or rejected safely and counted.
- A service in each language and framework (including scripts and the CMS) shows up in the store, or has a recorded exception.
- Clock drift on one host beyond the limit raises an alert.
- After retention expires, records are removed from the store and backups as decided in D18 and control 17.

---

## Evidence for audit

- The log inventory with owners, destinations, retention and exceptions.
- The written logging policy covering generation, transmission, storage, disposal and analysis.
- The schema document (fields, event vocabulary, time format).
- Redaction rules and the test results with the sample set.
- Transport configuration: TLS version, cipher suites, certificate setup, allowed sender list.
- Central store configuration: region, access roles, append-only or integrity settings, retention, access log samples.
- Results of the outage test, forgery test and tamper test with dates and reviewers.
- Alert rule definitions, owners, and samples of fired alerts with response records.
- Pipeline-health dashboard or report for a recent period, including drop and silence counts.
- Time synchronisation configuration and a drift check result.
- Processor contract with a hosted provider, if used (TO VERIFY).
- The compliance report from step 14 and the recorded answers to D1 to D24.
- Exception register entries with approvals and expiry dates.