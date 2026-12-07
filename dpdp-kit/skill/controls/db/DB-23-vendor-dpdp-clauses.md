# Control DB-23: Vendor DPDP Clauses (contracts with every vendor that can touch the database)

**DPDP:** Act s.8(2) a Data Fiduciary may engage a Data Processor "only under a valid contract"; DPDP Rules 2025 r.6(1)(f) "appropriate provision in the contract entered into between Data Fiduciary and a Data Processor for taking reasonable security safeguards"; Act s.8(6) breach intimation.
**Type:** Process (vendor contracts, legal)
**Bindings:** `dbVendorRegister`, `dpaTemplate`, `contractRepository`, `vendorAccessList`, `vendorReviewCycle`
**Related controls:** DB-21 DB data flow map, DB-04 Unique DBA accounts, DB-05 DB MFA, DB-07 DB audit logging, DB-15 Backup retention policy, 27 Data flow map

## Requirement

What the law asks: a processor handles personal data only under a valid contract (s.8(2)) that requires reasonable security safeguards (r.6(1)(f)).
What the control means in the app: every third party that stores, hosts, backs up, supports or can log in to a
database holding personal data — managed DB/cloud provider, backup/DR vendor, DBA support firm, DB tool SaaS,
outsourced developers — has a signed contract with DPDP clauses before access is granted, and the access matches
the contract.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Which vendors are in scope — Default: anyone with network, credential, console or backup access to a DB with personal data, including cloud providers (accept their standard DPA) and sub-processors.
- Clause source — reuse the company's DPA template if Legal has one; else `dpaTemplate` below as the checklist for Legal.
- Breach notice window to the fiduciary — Default: 24 hours from detection, so the fiduciary can meet its own obligations under s.8(6) and r.7.

## Rules

- No vendor gets DB credentials, console roles, VPN or backup access before a signed contract with DPDP clauses is in `contractRepository`. — why: s.8(2) requires the contract first.
- The contract covers at least: process only on documented instructions; security safeguards per r.6(1) (encryption, access control, logging, backups); confidentiality of staff; sub-processors only with approval and the same terms; breach notice within the agreed window with details; assistance with data principal requests and audits; return or erase data and backups at end of contract with a certificate; data location if restricted.
- Vendor access is named and individual (DB-04), MFA-protected (DB-05), logged (DB-07) and time-bound; no shared vendor login.
- `vendorAccessList` matches `dbVendorRegister`: an account for a vendor with no current contract is removed.
- Off-boarding: credentials revoked the same day; erase-or-return certificate collected.
- Contracts are reviewed when scope changes and at least yearly (`vendorReviewCycle`).

## Implementation steps

1. Build `dbVendorRegister` from DB-21, cloud billing, IAM users/roles, DB accounts and support tickets.
2. For each vendor, locate the contract; check it against the clause list in Rules.
3. Send gaps to Legal with `dpaTemplate`; suspend or restrict access where no contract exists.
4. Map each vendor to its DB accounts/roles in `vendorAccessList`.
5. Add the review to the yearly calendar.

## Deliverable

```markdown
# DB vendor register
Vendor · Service (managed DB / backup / DBA support / tool) · DBs and data categories · Access type (console/DB user/backup/VPN) · Accounts · Contract ref · DPDP clauses (Y/partial/N) · Sub-processors · Breach window · Signed date · Next review · Owner

# DPDP clause checklist (for Legal)
1. Processing on documented instructions only
2. Security safeguards: encryption, access control, logging, backups (r.6(1))
3. Staff confidentiality
4. Sub-processors: prior approval, flow-down terms
5. Breach notice within __ hours with nature, extent, timing, impact
6. Assistance with data principal rights and audits
7. Erase or return data and backups on exit, with certificate
8. Data location / transfer limits
```

## Verify

- [ ] Every vendor with DB, backup or console access has a contract with all checklist items.
- [ ] Every vendor DB account maps to a register row; no orphan vendor accounts.
- [ ] Off-boarded vendors have no active credentials and an erasure certificate on file.

## Evidence for audit

- DB vendor register with contract references and review dates.
- Signed DPAs / DPDP clause pages.
- Vendor access list export and off-boarding certificates.
