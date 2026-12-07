# Database Controls (DB-01 to DB-28)

Generic DPDP controls for databases, one file per row of the client database sheet (row 2 = DB-01).
Each file follows `../_TEMPLATE.md`. All are Type Infra or Process, so each has a Deliverable instead of code patterns.
Project-specific answers go in `.dpdp-kit/project-bindings.md`, as for the application controls.

"Sheet ref" is the client sheet's Rule Ref. Each control's **DPDP:** line cites the official text and notes where it differs.

| ID | Control | Sheet ref | Where | Priority | Responsible | Sheet note |
|---|---|---|---|---|---|---|
| [DB-01](DB-01-tde-encryption-at-rest.md) | DB Encryption at Rest (TDE) | Rule 6(a) | Oracle/SQL | High | DBA | Mandatory encryption |
| [DB-02](DB-02-encrypted-backups.md) | Encrypted DB Backups | Rule 6(a) | Backup | High | DBA/Infra | Required |
| [DB-03](DB-03-least-privilege-access.md) | Least Privilege DB Access | Rule 6(b) | DB Users | High | DBA | Minimum access |
| [DB-04](DB-04-unique-dba-accounts.md) | Unique DBA Accounts | Rule 6(b) | DBA Team | High | DBA | Mandatory |
| [DB-05](DB-05-db-mfa.md) | DB MFA | Rule 6(b) | DBA | High | Security | Required |
| [DB-06](DB-06-quarterly-privilege-review.md) | Privilege Review Quarterly | Rule 6(b) | DB Users | Medium | Security/DBA | Required |
| [DB-07](DB-07-db-audit-logging.md) | DB Audit Logging | Rule 6(c) | DB | High | DBA | Record all DB actions |
| [DB-08](DB-08-log-retention-1-year.md) | DB Log Retention 1 Year | Rule 6(e) | Log Storage | High | Security/IT | Must retain 12 months |
| [DB-09](DB-09-forward-logs-to-siem.md) | Forward DB Logs to SIEM | Rule 6(c) | Logging | Medium | Security/DBA | Required |
| [DB-10](DB-10-pii-masking-non-prod.md) | PII Masking in Non-Prod | Rule 6(g) | Test/UAT | High | DBA/QA | Protect PII |
| [DB-11](DB-11-data-minimization.md) | DB-Level Data Minimization | Rule 3(b) | DB Schema | Medium | DBA | Mandatory |
| [DB-12](DB-12-data-deletion-workflow.md) | Data Deletion Workflow | Rule 8 | DB Ops | High | DBA | DPDP right |
| [DB-13](DB-13-archival-policy.md) | Archival Policy | Rule 8 | DB Ops | Medium | DBA | Retention compliance |
| [DB-14](DB-14-restore-testing.md) | DB Restore Testing | Rule 6(d) | DB Backup | Medium | Infra/DBA | Ensure recoverability |
| [DB-15](DB-15-backup-retention-policy.md) | Backup Retention Policy | Rule 6(d) | Backup | Medium | Infra | Mandatory |
| [DB-16](DB-16-patch-compliance.md) | DB Patch Compliance | Rule 6(g) | DB | High | DBA | Must patch regularly |
| [DB-17](DB-17-db-hardening.md) | DB Hardening | Rule 6(g) | DB | Medium | DBA | Recommended |
| [DB-18](DB-18-network-segregation.md) | DB VLAN Segregation | Rule 6(g) | Network | High | Network | Mandatory |
| [DB-19](DB-19-no-internet-exposure.md) | No Internet Exposure | Rule 6(g) | Network | High | Network | Critical |
| [DB-20](DB-20-tls-for-db-connections.md) | TLS for DB Connections | Rule 6(a) | DB Network | High | DBA | Encrypt DB traffic |
| [DB-21](DB-21-db-data-flow-map.md) | DB Data Flow Map | Rule 6(g) | DBA | Medium | DB Team | Mandatory |
| [DB-22](DB-22-legacy-db-cleanup.md) | Legacy DB Cleanup | Rule 6(g) | DB | Medium | DBA | Remove outdated DBs |
| [DB-23](DB-23-vendor-dpdp-clauses.md) | Vendor DPDP Clauses | Rule 6(f) | Vendor DB | High | Legal/IT | Required |
| [DB-24](DB-24-schema-change-control.md) | Schema Change Control | Rule 6(g) | DevOps/DBA | Medium | DBA/DevOps | Mandatory |
| [DB-25](DB-25-dr-plan.md) | DB DR Plan | Rule 6(d) | DB Infra | High | Infra/DBA | Mandatory |
| [DB-26](DB-26-credentials-in-vault.md) | DB Credentials in Vault | Rule 6(a) | DevOps | High | DevOps | Secure credentials |
| [DB-27](DB-27-performance-logging.md) | DB Performance Logging | Rule 6(c) | DBA | Medium | DBA | Recommended |
| [DB-28](DB-28-no-prod-pii-in-test.md) | No Prod PII in Test | Rule 6(g) | QA/Dev | High | QA/DBA | Mandatory |

Overlaps with application controls: DB-10 and DB-28 with 28 Mask PII, DB-20 with 25 TLS, DB-21 with 27 Data flow map,
DB-26 with 26 Secrets. The DB file covers the database side and points to the application control for the rest.
