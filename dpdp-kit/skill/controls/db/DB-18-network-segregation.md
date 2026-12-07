# Control DB-18: Network Segregation (databases in their own isolated network zone)

**DPDP:** DPDP Rules 2025 r.6(1)(b) "appropriate measures to control access to the computer resources" and r.6(1)(g) technical measures. Network segregation is an engineering interpretation of these. Client sheet title: "DB VLAN Segregation", ref Rule 6(g).
**Type:** Infra (network: VLAN / subnets / security groups)
**Bindings:** `dbSubnets`, `dbSecurityGroups`, `allowedSources`, `adminAccessPath`, `networkDiagram`
**Related controls:** DB-19 No internet exposure, DB-05 DB MFA (admin path), DB-20 TLS for DB connections, DB-21 DB data flow map

## Requirement

What the law asks: control access to the computer resources that process personal data (r.6(1)(b)).
What the control means in the app: databases sit in a dedicated network zone (VLAN on-prem, private DB subnets in
the cloud). Only named application services and the admin access path can reach the DB port; everything else is
denied by default. Production and non-production DB networks are separate.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Zone model — Default: three tiers (public edge / private app / isolated DB subnets) per environment; on-prem: a DB VLAN with firewall rules between VLANs.
- Admin access path — options: bastion with MFA / SSM Session Manager / PAM tool / VPN. Default: SSM or PAM (no inbound SSH), because they log sessions.
- Prod vs non-prod — Default: separate VPCs or accounts; no peering between prod DB subnets and non-prod.

## Rules

- DB instances live only in `dbSubnets` that have no route to an internet gateway (DB-19).
- Inbound rules on `dbSecurityGroups` allow the DB port only from named sources (app security groups, `adminAccessPath`); NEVER `0.0.0.0/0` or whole VPC CIDRs. — why: a CIDR rule lets any compromised host reach the DB.
- Rules reference security groups / host identities, not broad IP ranges, where the platform allows.
- Outbound from DB subnets is denied except to what the DB needs (backup endpoints, patch repo via VPC endpoints).
- Prod DB networks are not reachable from dev/UAT networks, developer VPNs or CI runners except through `adminAccessPath`.
- Every allowed path is listed in `allowedSources` with a reason and owner; rules not in the list are removed.
- Network flow logs are on for DB subnets and kept with DB logs (DB-08).
- `networkDiagram` is current and matches the configuration.

## Implementation steps

1. Read the network config (IaC, cloud console, firewall exports); list every DB and its subnet, route table and security group.
2. Build `allowedSources` from the data-flow map (DB-21): which services and admin paths need which DB.
3. Move DBs into isolated subnets / VLAN if not already; tighten security groups to the list.
4. Set up `adminAccessPath`; remove direct inbound SSH/RDP and DB access from office/VPN ranges.
5. Enable flow logs; update `networkDiagram`.

## Deliverable

```hcl
# AWS (shape) — DB subnet group + security group allowing only the app SG
resource "aws_db_subnet_group" "db" { subnet_ids = var.isolated_db_subnet_ids }
resource "aws_security_group_rule" "app_to_db" {
  type = "ingress" from_port = 5432 to_port = 5432 protocol = "tcp"
  security_group_id        = aws_security_group.db.id
  source_security_group_id = aws_security_group.app.id      # not a CIDR
}
```

```markdown
# DB network access register
DB · Env · Subnet/VLAN · Port · Allowed source (SG/host) · Purpose · Owner · Last reviewed
```

## Verify

- [ ] No DB security group / firewall rule allows `0.0.0.0/0`, `::/0` or an entire VPC/office CIDR.
- [ ] DB subnets' route tables have no internet gateway route.
- [ ] From a non-prod host and a CI runner, a connection test to the prod DB port fails.
- [ ] Every inbound rule matches a row in `allowedSources`.

## Evidence for audit

- Network diagram showing DB zones per environment.
- Security group / firewall rule export with dates.
- DB network access register.
- Connection test results from disallowed sources.
