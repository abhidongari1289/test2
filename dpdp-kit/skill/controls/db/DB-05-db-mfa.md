# Control DB-05: DB MFA (admin access to databases needs a second factor)

**DPDP:** DPDP Rules 2025 r.6(1)(b) "appropriate measures to control access to the computer resources" — MFA through a jump host or PAM is an engineering interpretation of this.
**Type:** Infra (bastion / PAM / identity provider)
**Bindings:** `accessPath` (bastion, SSM, PAM, VPN), `pamTool`, `identityProvider`, `dbNetworkRule`, `sessionRecording`
**Related controls:** DB-04 Unique DBA accounts, DB-18 Network segregation, DB-19 No internet exposure, DB-07 DB audit logging

## Requirement

What the law asks: control access to the computer resources that process personal data (r.6(1)(b)).
What the control means in the app: a person can reach a production database only after authenticating with
MFA. Most engines cannot do MFA natively, so the database is network-reachable only from an MFA-protected path
(PAM, bastion with SSO+MFA, AWS SSM Session Manager, MFA VPN) and direct connections from laptops are refused.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- `accessPath` — PAM (CyberArk, BeyondTrust, Teleport, StrongDM), AWS SSM port forwarding with SSO+MFA, or a bastion behind an MFA VPN. Default: the cloud provider's session manager with SSO MFA, because it needs no open inbound port.
- Scope — Default: MFA for every human connection to production and pre-prod; service accounts are exempt but restricted by network and credential (DB-26).
- Session recording — Default: on for production admin sessions where the tool supports it.

## Rules

- Production DB ports accept connections only from app subnets and `accessPath`; NEVER from office IP ranges or `0.0.0.0/0` (DB-18, DB-19). — why: otherwise MFA on the bastion is bypassed.
- MFA is enforced at `identityProvider` (phishing-resistant: authenticator app push with number matching, FIDO2) for every human session; SMS OTP only where nothing else is possible.
- Where the engine supports it, add DB-level strong auth too: RDS IAM auth (short-lived tokens), Azure AD auth for SQL, Kerberos for Oracle/SQL Server.
- No standing SSH keys or static passwords that reach the DB without passing MFA.
- Sessions time out after inactivity (Default: 15 minutes) and have a maximum length (Default: 8 hours).
- Access through `pamTool` is logged with person, time, target and duration; recordings kept per DB-08.
- MFA exemptions are listed, justified and reviewed in DB-06.

## Implementation steps

1. Map how people reach each DB today (security groups, firewall rules, VPN, bastions, IDE direct connections).
2. Choose `accessPath`; integrate with `identityProvider` and enforce MFA policy.
3. Tighten `dbNetworkRule` to app subnets + `accessPath` only.
4. Enable `sessionRecording` and connection logging.
5. Remove old bastion SSH keys and direct access paths; announce the new path to the team.

## Deliverable

```hcl
# DB security group: app subnet + SSM/bastion only, no office/public CIDR
resource "aws_security_group_rule" "db_from_bastion" {
  type = "ingress" from_port = 5432 to_port = 5432 protocol = "tcp"
  security_group_id = aws_security_group.db.id source_security_group_id = aws_security_group.bastion.id
}
```

```bash
# DBA connection: SSO login (MFA enforced by IdP) → SSM port forward → short-lived IAM DB token
aws sso login --profile prod-dba
aws ssm start-session --target "$BASTION_ID" --document-name AWS-StartPortForwardingSessionToRemoteHost \
  --parameters host="$DB_HOST",portNumber=5432,localPortNumber=15432
PGPASSWORD=$(aws rds generate-db-auth-token --hostname "$DB_HOST" --port 5432 --username "dba_priya.k") psql -h localhost -p 15432
```

## Verify

- [ ] DB security group / firewall lists no source other than app subnets and `accessPath`.
- [ ] A connection attempt from a laptop on the office network without `accessPath` is refused.
- [ ] IdP policy shows MFA required for the groups that can open DB sessions.
- [ ] PAM/SSM logs show person, time and target for a sample of sessions.

## Evidence for audit

- Network rule export per DB.
- IdP MFA policy screenshot/export.
- PAM/session log sample with recordings list.
- MFA exemption list with justification.
