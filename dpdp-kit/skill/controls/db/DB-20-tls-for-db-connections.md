# Control DB-20: TLS for DB Connections (all database traffic encrypted and verified)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "appropriate data security measures, such as securing of personal data through encryption"
**Type:** Infra (DB server settings and every DB client)
**Bindings:** `dbTlsServerSetting`, `dbTls` (app clients), `dbCaBundle`, `adminClients`, `replicationLinks`
**Related controls:** 25 TLS (edge, services, outbound — shared rules live there), DB-17 DB hardening, DB-18 Network segregation, DB-26 Credentials in vault

## Requirement

What the law asks: secure personal data through encryption (r.6(1)(a)).
What the control means in the app: the database refuses unencrypted connections, and every client — application
services, migrations, ETL/BI tools, admin tools, replication and backup agents — connects with TLS 1.2+ and
verifies the server certificate. Control 25 covers the app-side client rule; this control covers the DB server
and the non-app clients.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Server enforcement — Default: require TLS on the server (not just allow it), because a client mis-config then fails loudly instead of falling back to plaintext.
- Verification mode — Default: `verify-full` / `rejectUnauthorized: true` with the provider CA bundle (`dbCaBundle`) in every environment.
- Certificate rotation — managed DBs rotate CAs on a schedule (e.g. RDS CA); Default: track the CA expiry and update `dbCaBundle` before it.

## Rules

- The DB server rejects non-TLS connections: PostgreSQL `rds.force_ssl=1` / `hostssl` only in `pg_hba.conf`; MySQL `require_secure_transport=ON`; SQL Server `Force Encryption=Yes`; Oracle `SQLNET.ENCRYPTION_SERVER=REQUIRED` or TCPS listener only.
- Minimum protocol TLS 1.2 on the server (`ssl_min_protocol_version = 'TLSv1.2'`, MySQL `tls_version`, SQL Server/OS SCHANNEL settings).
- Every client verifies the certificate (`sslmode=verify-full`, `rejectUnauthorized: true`, `Encrypt=True;TrustServerCertificate=False`). NEVER `sslmode=require` without verification in production. — why: encryption without verification allows a man-in-the-middle.
- App DB TLS follows control 25 (no environment-based bypass).
- Admin tools (`adminClients`: psql, SQL Developer, SSMS, DBeaver) and BI/ETL connections are configured for TLS too.
- Replication, read-replica and DR links (`replicationLinks`) are encrypted (in-region by the provider, cross-region/on-prem explicitly).
- `dbCaBundle` is kept in the repo or image, with its expiry recorded.

## Implementation steps

1. List every client of each DB: app services, migrations, cron jobs, BI/ETL, admin tools, replication.
2. Check the server setting `dbTlsServerSetting` and the TLS mode of each client.
3. Fix clients first (verify-full + CA bundle), then turn on server enforcement.
4. Set minimum TLS version; restart where needed in the maintenance window.
5. Record the CA expiry and add a reminder.

## Deliverable

```hcl
# RDS PostgreSQL parameter group (shape)
parameter { name = "rds.force_ssl"            value = "1" }
parameter { name = "ssl_min_protocol_version" value = "TLSv1.2" }
```

```text
# client connection strings
postgresql://app@db.internal:5432/app?sslmode=verify-full&sslrootcert=/etc/ssl/rds-ca.pem
Server=db.internal;Database=app;Encrypt=True;TrustServerCertificate=False;     # SQL Server
(ADDRESS=(PROTOCOL=TCPS)(HOST=db.internal)(PORT=2484))                         # Oracle TCPS
```

## Verify

- [ ] A non-TLS connection attempt (`psql "sslmode=disable"`, `mysql --ssl-mode=DISABLED`) is refused.
- [ ] `SELECT ssl, version FROM pg_stat_ssl JOIN pg_stat_activity USING (pid);` (or engine equivalent) shows every live session on TLS 1.2+.
- [ ] Code and config search finds no `sslmode=disable|require|prefer`, `TrustServerCertificate=True`, or `rejectUnauthorized: false` for DB connections.
- [ ] CA bundle expiry is recorded and later than the next review date.

## Evidence for audit

- DB server TLS parameters per environment (parameter group / config export).
- Session TLS query output with date.
- List of DB clients and their TLS mode.
