# Control DB-26: DB Credentials in Vault (database passwords live in a secret store and rotate)

**DPDP:** DPDP Rules 2025 r.6(1)(a) security measures and r.6(1)(b) "appropriate measures to control access to the computer resources used for such processing". Credential vaulting is an engineering interpretation of these. Client sheet ref: Rule 6(a).
**Type:** Infra (secret store, DB accounts, rotation)
**Bindings:** `dbSecretStore`, `dbSecretNames`, `dbRotation`, `dbAuthMode`, `humanDbAccess`
**Related controls:** 26 Secrets (general rules: no secrets in code/CI/bundles, scanning), DB-03 Least privilege access, DB-04 Unique DBA accounts, DB-05 DB MFA, DB-25 DR plan

## Requirement

What the law asks: security measures and access control over resources that process personal data (r.6(1)(a),(b)).
What the control means in the app: every database credential — app users, migration/deploy users, admin/master
users, replication and backup users — is stored in a managed secret store or replaced by short-lived identity
auth, is readable only by the workload that needs it, and is rotated on a schedule and after any exposure.
General secret hygiene (repo, CI, frontend, scanning) is control 26; this control covers the DB side.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `dbAuthMode` — options: password in secret store with managed rotation / IAM database authentication (RDS IAM, Azure AD/Entra auth, Oracle wallet / Kerberos). Default: managed rotation in the secret store, IAM auth where the driver and pool support token refresh.
- Rotation period — Default: 90 days for app/deploy users, 30 days for admin/master, immediate after exposure or staff exit.
- Human access — Default: no standing passwords; DBAs get credentials via PAM/vault checkout or IAM auth (DB-04, DB-05).

## Rules

- Each DB login has one secret in `dbSecretStore` under a predictable name in `dbSecretNames`; NEVER a DB password in code, `.env` committed files, CI variables in plain text, Terraform state outputs, or wiki pages.
- One DB account per service and purpose (app read/write, migrations, reporting, backup); no service uses the master/admin user. — why: rotation and least privilege need separate accounts.
- The master/admin password is vaulted, used only through break-glass, and every checkout is logged.
- Rotation is automated (`dbRotation`) and the app picks up new credentials without redeploy (refetch on auth failure, or connection pool refresh).
- Store access policy grants each service only its own DB secrets.
- Connection strings in logs and errors are redacted (no password, no full DSN).
- Replicas and DR databases (DB-25) use their own secrets, also rotated.

## Implementation steps

1. Inventory DB accounts per database and where each password lives today.
2. Create per-purpose accounts; move each password to `dbSecretStore`.
3. Enable `dbRotation` (e.g. AWS Secrets Manager RDS rotation Lambda, `manage_master_user_password` on RDS).
4. Wire the app loader (control 26) and pool refresh; test a rotation in non-prod.
5. Rotate every DB password that was ever in code, CI or chat.

## Deliverable

```hcl
# Terraform (shape) — RDS master password managed by Secrets Manager, never in state
resource "aws_db_instance" "main" {
  manage_master_user_password   = true
  iam_database_authentication_enabled = true
}
resource "aws_secretsmanager_secret_rotation" "app_db" {
  secret_id           = aws_secretsmanager_secret.app_db.id
  rotation_lambda_arn = var.rds_rotation_lambda_arn
  rotation_rules { automatically_after_days = 90 }
}
```

```markdown
# DB credential register
DB · Account · Purpose · Secret name · Readers (service/role) · Rotation period · Last rotated · Owner
```

## Verify

- [ ] Code, CI and IaC search finds no DB passwords or full DSNs with credentials.
- [ ] No application connects as the master/admin user.
- [ ] Each DB secret has rotation enabled and a last-rotated date within its period.
- [ ] A forced rotation in non-prod did not break the app.

## Evidence for audit

- DB credential register.
- Secret store rotation configuration and history.
- Store access policy export per service.
