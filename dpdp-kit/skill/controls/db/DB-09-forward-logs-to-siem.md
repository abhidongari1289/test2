# Control DB-09: Forward DB Logs to SIEM (database activity monitored, not just stored)

**DPDP:** DPDP Rules 2025 r.6(1)(c) "enabling the visibility on the accessing of such personal data, through appropriate logs, monitoring and review, for enabling detection of unauthorised access, its investigation, remediation"; supports Act s.8(6) breach intimation. Client sheet ref: Rule 6(c).
**Type:** Infra (logging pipeline, detection)
**Bindings:** `dbLogSources`, `logShipper`, `siem`, `detectionRules`, `alertRouting`
**Related controls:** DB-07 DB audit logging, DB-08 Log retention 1 year, DB-06 Quarterly privilege review, DB-27 Performance logging

## Requirement

What the law asks: visibility on access to personal data through logs, monitoring and review, so unauthorised access is detected (r.6(1)(c)).
What the control means in the app: database audit events reach a central SIEM within minutes, are parsed into
searchable fields (user, source IP, object, action, rows), and a defined set of detection rules alert a named
on-call owner. Logs nobody reads do not meet "monitoring and review".

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- SIEM — reuse what Security runs (Splunk, Microsoft Sentinel, Elastic, Wazuh, AWS Security Lake/OpenSearch). Default: the organisation's existing SIEM; do not build a new one for the DB.
- Shipping path — native integration (CloudWatch → SIEM, Azure Monitor → Sentinel) vs agent on host. Default: native for managed DBs, agent (Fluent Bit/Splunk UF) for self-hosted.
- Alert owner and hours — Default: Security on-call for high alerts, DBA team daily review for medium.

## Rules

- Every production database that holds personal data forwards audit, login and privilege-change events to `siem`. — why: one unmonitored DB is where an attacker goes.
- Forwarding latency is under 15 minutes; a silent source (no events for 1 hour on a live DB) raises an alert.
- Events are parsed with at least: timestamp (UTC), DB instance, DB user, OS/app user if known, client IP, action, object, success/failure.
- NEVER forward raw bind values or result data to the SIEM unless required; mask or drop them in the shipper. — why: the SIEM becomes another PII store.
- Minimum detection rules: repeated failed logins; login by a disabled/shared/break-glass account; DBA login outside change window; GRANT/ALTER USER/role change; bulk SELECT or export on PII tables above threshold; audit disabled or truncated; access from an unexpected network.
- Each alert has an owner, severity and runbook; alerts feed incident response and breach assessment (s.8(6)).
- The transport is TLS and the shipper credentials are in the vault (DB-26).

## Implementation steps

1. Take `dbLogSources` from DB-07; confirm each produces audit events.
2. Configure `logShipper` per source; parse into the SIEM's schema (e.g. Splunk CIM, Elastic ECS).
3. Write `detectionRules` with thresholds tuned on 2 weeks of baseline.
4. Set `alertRouting` (pager/ticket) and a runbook per rule.
5. Run the test events under Verify and record results.

## Deliverable

```yaml
# Fluent Bit (shape) — self-hosted PostgreSQL with pgaudit → SIEM over TLS
[INPUT]  Name tail  Path /var/log/postgresql/*.log  Tag db.pg
[FILTER] Name grep  Match db.pg  Regex log AUDIT:
[FILTER] Name modify Match db.pg Remove bind_params
[OUTPUT] Name splunk Match db.* Host siem.internal Port 8088 TLS On Splunk_Token ${SIEM_HEC_TOKEN}
```

```text
# Detection rule (pseudo-SPL) — bulk read of PII tables
index=db action=SELECT object IN (employee, dependent, claim) | stats sum(rows) by db_user, client_ip span=10m
| where sum(rows) > 5000 AND db_user NOT IN (etl_svc) → severity=high, owner=security-oncall
```

## Verify

- [ ] Every production DB in the inventory shows events in the SIEM in the last hour.
- [ ] Test: 10 failed logins, a GRANT, and a 10k-row SELECT on a PII table each raise the expected alert.
- [ ] Stopping a shipper raises the silent-source alert.
- [ ] Sample SIEM events contain no bind values or result data.

## Evidence for audit

- List of DB sources onboarded to the SIEM with date.
- Detection rule list with owner and severity.
- Alert test records and one closed alert ticket with review notes.
