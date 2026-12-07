# Control DB-27: DB Performance Logging (slow-query logs that help detection without leaking PII)

**DPDP:** DPDP Rules 2025 r.6(1)(c) "appropriate measures to ensure visibility on the accessing of such personal data, through appropriate logs, monitoring and review". Slow-query logging is a supporting signal, an engineering interpretation; DB-07 is the primary access log.
**Type:** Infra (DB parameters, log pipeline)
**Bindings:** `slowQueryConfig`, `queryInsightsTool`, `perfLogDestination`, `bindValueRedaction`, `perfAlertRules`
**Related controls:** DB-07 DB audit logging, DB-08 Log retention 1 year, DB-09 Forward logs to SIEM, DB-03 Least privilege access

## Requirement

What the law asks: visibility on access to personal data through logs, monitoring and review (r.6(1)(c)).
What the control means in the app: long-running and unusually heavy queries are captured and reviewed, so that
bulk reads of personal data (exfiltration, runaway reports, missing pagination) are noticed. The logs themselves
must not become a new copy of personal data: query text is normalised and bind values are not stored.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Threshold — Default: 1 second for OLTP; tune after a week of data.
- Tool — reuse what exists (RDS Performance Insights, pg_stat_statements, MySQL slow log + performance_schema, SQL Server Query Store, Oracle AWR/ASH). Default: the managed option plus normalised statement stats.
- Retention — Default: follow DB-08 (one year) if the logs are shipped to the SIEM; else 30 days locally.

## Rules

- Slow-query capture is on in production for every DB with personal data (`slowQueryConfig`).
- NEVER log bind parameter values or full literal SQL with personal data: use normalised statements (`pg_stat_statements`, Query Store, Performance Insights digests) or redact literals. — why: `WHERE email = 'x@y'` puts PII in logs.
- PostgreSQL: do not enable `log_statement = 'all'` or `log_parameter_max_length` > 0 in production; keep `log_min_duration_statement` for duration only with `log_parameter_max_length_on_error = 0`.
- Perf logs go to `perfLogDestination` with the same access control as audit logs; readable by DBA/Security only.
- `perfAlertRules` alert on unusually large result sets or scan volume on PII tables (rows returned, bytes read) from app or human accounts.
- Findings are reviewed at least monthly; a suspicious bulk read is handled as a possible breach.
- Retention follows DB-08 if used for investigations.

## Implementation steps

1. Enable `queryInsightsTool` and slow-query capture with redaction (`bindValueRedaction`).
2. Check a sample of the logs for literals and parameter values; fix config until none appear.
3. Ship to `perfLogDestination` / SIEM (DB-09) and set retention.
4. Add `perfAlertRules` for large reads on PII tables.
5. Schedule the monthly review.

## Deliverable

```ini
# PostgreSQL / RDS parameter group (shape)
shared_preload_libraries = 'pg_stat_statements'
log_min_duration_statement = 1000
log_parameter_max_length = 0
log_parameter_max_length_on_error = 0
log_statement = 'ddl'
```

```sql
-- MySQL: slow log without full literals; analyse via digests
SET GLOBAL slow_query_log = ON; SET GLOBAL long_query_time = 1;
SELECT digest_text, count_star, sum_rows_sent FROM performance_schema.events_statements_summary_by_digest
ORDER BY sum_rows_sent DESC LIMIT 20;
-- SQL Server: ALTER DATABASE app SET QUERY_STORE = ON;   Oracle: AWR/ASH reports (Diagnostics Pack licence)
```

## Verify

- [ ] Slow-query capture is enabled on every in-scope production DB.
- [ ] A sample of 50 recent log entries contains no email, phone, ID or name values.
- [ ] Perf logs are access-restricted and retained per decision.
- [ ] A test bulk read on a PII table raises an alert.

## Evidence for audit

- Parameter group / DB config export.
- Redacted log sample.
- Monthly review notes and alert history.
