# Control DB-19: No Internet Exposure (no database reachable from the public internet)

**DPDP:** DPDP Rules 2025 r.6(1)(b) "appropriate measures to control access to the computer resources" and r.6(1)(g); Act s.8(5) reasonable security safeguards. Client sheet ref: Rule 6(g).
**Type:** Infra (network edge, DB configuration)
**Bindings:** `dbInventory`, `publicAccessGuard`, `externalScan`, `adminAccessPath`
**Related controls:** DB-18 Network segregation, DB-17 DB hardening, DB-05 DB MFA, 23 Vulnerability scans

## Requirement

What the law asks: control access to computer resources and take reasonable safeguards against a breach (r.6(1)(b), s.8(5)).
What the control means in the app: no database, its replicas, snapshots or admin consoles can be reached from the
internet — no public IP, no public endpoint, no port forward, no public snapshot. Admins reach DBs only through
the controlled path. Rated Critical: an exposed DB port is the most common cause of bulk personal data leaks.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Enforcement level — Default: preventive guardrail (SCP / Azure Policy / GCP org policy) blocking public DB settings, plus a detective alert.
- Third parties that need data (BI tools, vendors) — Default: never a public DB endpoint; use an API, a private link/VPN, or an export through an approved channel (DB-23).

## Rules

- NEVER set `publicly_accessible = true` (RDS), public network access (Azure SQL), public IP (Cloud SQL), or a public IP on a self-managed DB host. — why: one setting exposes the DB port to scanners within minutes.
- DB snapshots and backups are never shared publicly or with unknown accounts.
- No NAT, load balancer or port forward exposes a DB port (1521, 1433, 3306, 5432, 27017, 6379, 9200).
- DB admin consoles (Oracle EM, pgAdmin, phpMyAdmin, Adminer) are not exposed to the internet.
- Admin access goes only through `adminAccessPath` (DB-18) with MFA (DB-05); no "temporary" public access for debugging.
- `publicAccessGuard` blocks public settings at the org/account level, and an alert fires within 1 hour if one appears.
- `externalScan` of all public IPs and domains runs at least monthly and checks DB ports.
- Any exposure found is treated as a possible breach: close it, check DB audit logs (DB-07) for outside connections, and assess s.8(6) intimation.

## Implementation steps

1. List every DB, replica and snapshot in `dbInventory` with its public-access setting and IP.
2. Turn off public access; move DBs into private subnets (DB-18).
3. Check snapshot sharing; remove public/unknown shares.
4. Apply `publicAccessGuard` and the detective alert.
5. Run `externalScan` against all public IPs/domains; record results.

## Deliverable

```hcl
resource "aws_db_instance" "main" { publicly_accessible = false db_subnet_group_name = aws_db_subnet_group.db.name }
```

```json
// AWS Config managed rules (detective)
["rds-instance-public-access-check", "rds-snapshots-public-prohibited", "restricted-common-ports"]
```

```bash
# external check from outside the network
nmap -Pn -p 1521,1433,3306,5432,27017,6379,9200 <public-ip-or-domain>   # expected: filtered/closed
```

## Verify

- [ ] No DB in any account/subscription has public access on or a public IP.
- [ ] No snapshot is public or shared with an unknown account.
- [ ] External scan from the internet shows all DB ports closed/filtered on every public IP and domain.
- [ ] Guardrail blocks an attempt to enable public access (tested in non-prod).

## Evidence for audit

- DB inventory with public-access setting per instance (console/CLI export).
- External port scan results with date.
- Guardrail / Config rule definition and compliance report.
