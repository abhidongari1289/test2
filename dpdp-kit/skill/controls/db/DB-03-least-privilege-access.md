# Control DB-03: Least Privilege DB Access (each account gets only what its job needs)

**DPDP:** DPDP Rules 2025 r.6(1)(b) "appropriate measures to control access to the computer resources used by such Data Fiduciary"
**Type:** Infra (database roles and grants)
**Bindings:** `dbAccountList`, `roleModel`, `appDbUser`, `migrationDbUser`, `readOnlyRoles`, `piiTables`
**Related controls:** DB-04 Unique DBA accounts, DB-05 DB MFA, DB-06 Quarterly privilege review, DB-26 Credentials in vault, 27 Data flow map

## Requirement

What the law asks: control access to the computer resources that process personal data (r.6(1)(b)).
What the control means in the app: every database login (application, migration, reporting, support, DBA) has a
defined role with the minimum privileges for its purpose. The application cannot drop tables, reporting cannot
write, support cannot read PII it does not need, and nobody uses the superuser for daily work.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `roleModel` — Default: `app_rw` (DML on app schema only), `app_migrate` (DDL, used only by the pipeline), `app_ro` (SELECT, no PII columns or via masked views), `dba_<name>` (personal admin, DB-04).
- Per-service schemas/users in a microservice setup — Default: one user per service, granted only its own schema.
- PII column restriction for read-only/reporting users — column grants, masked views, or row-level security. Default: views that exclude or mask `piiTables` columns.

## Rules

- The application user MUST NOT own the schema or hold DDL, `SUPERUSER`, `rds_superuser`, `DBA`, `sysadmin`, `db_owner`, `CREATEROLE` or `GRANT OPTION`. — why: SQL injection then cannot drop or exfiltrate beyond its grants.
- Schema changes run as `migrationDbUser`, from CI only (DB-24); its credentials are not available to the running app.
- Grants go to roles, not directly to users; users are members of roles.
- `PUBLIC` has no privileges on application schemas (`REVOKE ALL ON SCHEMA app FROM PUBLIC`).
- Reporting/BI and support accounts are read-only and see PII only where their purpose requires it.
- Built-in admin accounts (`postgres`, `sa`, `SYS`/`SYSTEM`, RDS master user) are break-glass only (DB-04).
- Default privileges are set so new tables do not silently become readable by wide roles.
- Service users in one environment have no login rights in another.

## Implementation steps

1. Export current users, roles and grants into `dbAccountList` (queries under Verify).
2. Agree the `roleModel`; map each existing account to a role or mark it for removal.
3. Create roles and masked views for `piiTables`; regrant; revoke excess.
4. Split `appDbUser` and `migrationDbUser`; update app and CI configs (DB-26).
5. Run the app's test suite and smoke tests on the reduced grants before production rollout.

## Deliverable

```sql
-- PostgreSQL role model (shape)
CREATE ROLE app_rw NOLOGIN;  CREATE ROLE app_ro NOLOGIN;  CREATE ROLE app_migrate NOLOGIN;
REVOKE ALL ON SCHEMA app FROM PUBLIC;
GRANT USAGE ON SCHEMA app TO app_rw, app_ro;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE app_migrate IN SCHEMA app GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
GRANT SELECT ON app.v_employee_masked TO app_ro;        -- no direct grant on app.employee
CREATE USER svc_claims LOGIN IN ROLE app_rw;
```

```markdown
# DB account register
Account · Type (app/migration/report/human/break-glass) · Role · Schemas · PII access (Y/N, why) · Owner · Created · Last reviewed
```

## Verify

- [ ] PostgreSQL: `SELECT rolname, rolsuper, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolcanlogin;` — only break-glass accounts have elevated flags.
- [ ] Oracle: `SELECT grantee, granted_role FROM dba_role_privs WHERE granted_role IN ('DBA','IMP_FULL_DATABASE','EXP_FULL_DATABASE');` lists no app accounts.
- [ ] SQL Server: `sys.server_role_members` / `db_owner` membership has no app logins.
- [ ] App user cannot run `DROP TABLE` or `CREATE TABLE` (test it).
- [ ] Read-only roles cannot select PII columns outside approved views.

## Evidence for audit

- DB account register with role and owner per account.
- Grants export, dated.
- Test output showing the app user is refused DDL.
