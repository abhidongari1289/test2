# Control DB-06: Quarterly Privilege Review (check every DB account and grant each quarter)

**DPDP:** DPDP Rules 2025 r.6(1)(b) access control and r.6(1)(c) "monitoring and review"; quarterly frequency is a client choice, not set by the Rules.
**Type:** Process (access review)
**Bindings:** `reviewOwner`, `grantsExportScript`, `dbAccountList`, `hrLeaverFeed`, `reviewRecordLocation`
**Related controls:** DB-03 Least privilege, DB-04 Unique DBA accounts, DB-05 DB MFA, DB-07 DB audit logging

## Requirement

What the law asks: control access to computer resources (r.6(1)(b)) and review access for detection and
remediation (r.6(1)(c)).
What the control means in the app: every quarter, someone accountable compares who can access each database
holding personal data against who should, removes what is not justified, and keeps a signed record. Access
creeps; this review is how it is pulled back.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `reviewOwner` — Default: Security runs it; each account's business/technical owner attests; DBA applies removals.
- Scope — Default: production and pre-prod DBs with personal data, including replicas, reporting/BI connections and vault/PAM access to DB credentials.
- Unused-account threshold — Default: no login in 90 days → disable unless the owner justifies it.

## Rules

- The review runs every quarter and is complete within 15 working days of quarter end.
- Input is a fresh export from the database itself (`grantsExportScript`), not the register alone. — why: the register drifts from reality.
- Every account needs an owner, a purpose, and an attestation of "keep", "reduce" or "remove".
- Reviewers do not approve their own access; a DBA's access is attested by their manager or Security.
- Removals and reductions are applied within 5 working days of the review and re-verified.
- Leavers from `hrLeaverFeed` found during review are a finding (DB-04 says 1 working day).
- Unused accounts past the threshold are disabled, not just noted.
- The record is kept for at least one year (r.6(1)(e), DB-08).

## Implementation steps

1. Write `grantsExportScript` per engine (queries below); store it in the repo.
2. Run it at quarter end; diff against `dbAccountList` and the previous review.
3. Send each owner their accounts for attestation; chase to completion.
4. DBA applies changes; rerun the export to confirm.
5. File the record in `reviewRecordLocation` with sign-off.

## Deliverable

```sql
-- PostgreSQL: accounts, roles, last login (needs log_connections / pgaudit or RDS logs for last login)
SELECT r.rolname, r.rolsuper, r.rolvaliduntil, array_agg(m.rolname) AS member_of
FROM pg_roles r LEFT JOIN pg_auth_members am ON am.member = r.oid LEFT JOIN pg_roles m ON m.oid = am.roleid
WHERE r.rolcanlogin GROUP BY 1,2,3 ORDER BY 1;
-- Oracle
SELECT username, account_status, last_login, profile FROM dba_users WHERE oracle_maintained = 'N';
-- SQL Server
SELECT p.name, p.type_desc, p.is_disabled, r.name AS server_role FROM sys.server_principals p
LEFT JOIN sys.server_role_members rm ON rm.member_principal_id = p.principal_id
LEFT JOIN sys.server_principals r ON r.principal_id = rm.role_principal_id WHERE p.type IN ('S','U','G');
```

```markdown
# DB privilege review — Q<n> <year>
Database · Account · Roles/grants · Owner · Purpose · Last login · Decision (keep/reduce/remove) · Attested by · Applied on · Verified
Summary: accounts reviewed · removed · reduced · leavers found · exceptions
Sign-off: Security <name/date> · DBA lead <name/date>
```

## Verify

- [ ] A review record exists for each of the last four quarters, signed.
- [ ] Every "remove/reduce" decision has an applied date and the post-change export confirms it.
- [ ] No account in the current export lacks an owner.
- [ ] No leaver from the HR feed holds an active DB account.

## Evidence for audit

- Quarterly review records with attestations and sign-off.
- Before/after grant exports.
- Tickets for removals.
