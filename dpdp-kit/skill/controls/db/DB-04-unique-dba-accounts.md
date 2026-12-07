# Control DB-04: Unique DBA Accounts (no shared admin logins)

**DPDP:** DPDP Rules 2025 r.6(1)(b) access control and r.6(1)(c) "visibility on the accessing of such personal data" — unique accounts are what make access attributable.
**Type:** Process + Infra (DBA team accounts) `identitySource`, `pamTool`
**Related controls:** DB-03 Least privilege, DB-05 DB MFA, DB-06 Quarterly privilege review, DB-07 DB audit logging, DB-26 Credentials in vault

## Requirement

What the law asks: control access to resources (r.6(1)(b)) and keep visibility of who accessed personal data
(r.6(1)(c)).
What the control means in the app: every person who administers a database logs in with their own named
account. Shared logins (`sa`, `SYSTEM`, `postgres`, RDS master user, `dbadmin`) are locked away for break-glass,
so every audit log line (DB-07) names a real person.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `identitySource` — local DB users vs directory/IAM-integrated logins (AD/Kerberos for SQL Server and Oracle, IAM DB auth for RDS, LDAP for PostgreSQL). Default: directory/IAM-integrated, so leavers are removed in one place.
- Break-glass custody — Default: master password in the vault (DB-26) with two-person checkout via `pamTool`, rotated after every use.
- Vendor/contractor DBAs — Default: named accounts with an expiry date, no standing access.

## Rules

- NEVER share a DB login between people, including inside the DBA team and with vendors. — why: a shared account makes the audit trail useless.
- Built-in superusers are not used for routine work; their passwords are held in the vault and their use raises an alert.
- Named DBA accounts follow `dba_<firstname.lastname>` (or the directory identity) so logs map to a person.
- Accounts are created on a ticket and removed within 1 working day of the person leaving or changing role.
- Service accounts are non-interactive: interactive login from a person's workstation is blocked or alerted.
- Contractor accounts carry an expiry (`VALID UNTIL`, `PASSWORD_LIFE_TIME`, directory expiry).
- Every break-glass use has a ticket: who, when, why, what was done, password rotated after.

## Implementation steps

1. List `sharedAccounts` (logins used by more than one person or by both a person and a service).
2. Build `dbaRoster`: every person needing admin access, their reason, and their target role (DB-03).
3. Create named accounts (prefer `identitySource` integration); grant admin roles to them.
4. Move shared-account passwords to the vault; rotate; set up `breakGlassProcedure` and alerting on use.
5. Disable or lock shared accounts that are not needed for break-glass.

## Deliverable

```sql
-- PostgreSQL / RDS: named admin via IAM auth, master user kept for break-glass
CREATE USER "dba_priya.k" WITH LOGIN; GRANT rds_iam TO "dba_priya.k"; GRANT dba_admin TO "dba_priya.k";
ALTER USER "dba_vendor.x" VALID UNTIL '2027-03-31';
-- Oracle: lock shared accounts not needed
ALTER USER dbadmin ACCOUNT LOCK;
-- SQL Server: Windows/AD login instead of shared SQL login
CREATE LOGIN [CORP\priya.k] FROM WINDOWS; ALTER SERVER ROLE sysadmin ADD MEMBER [CORP\priya.k];
ALTER LOGIN shared_dba DISABLE;
```

```markdown
# Break-glass use record
Date/time · Account · Person · Ticket · Reason · Actions taken · Password rotated (Y/date) · Approver
```

## Verify

- [ ] Every interactive login in the last 30 days of audit logs (DB-07) maps to a named person.
- [ ] Shared/built-in accounts are locked or vault-held; their logins in the last 90 days each have a break-glass record.
- [ ] `dbaRoster` matches the DB's admin role members exactly; no leavers present (compare with HR leaver list).
- [ ] Contractor accounts have an expiry date.

## Evidence for audit

- `dbaRoster` with role, owner and start/end dates.
- Export of admin role members per database.
- Break-glass records and alert configuration.
