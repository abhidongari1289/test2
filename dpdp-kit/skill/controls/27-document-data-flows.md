# Control 27: Document Flows (application personal-data flow map)

**DPDP:** DPDP Rules 2025 r.6(1)(g) — general clause; a data-flow map is an engineering interpretation. It also underpins r.6(1)(c) logging, Act s.11 (control 19) and r.8 erasure.
**Type:** Process (documentation kept in the repo)
**Bindings:** `flowMapLocation`, `personalDataSources`, `thirdPartyRecipients`, `prTemplate`
**Related controls:** 19 Data export, 21 Secure SDLC, 28 No prod data in UAT; also 5 Data minimisation, 17 Deletion

## Requirement

What the law asks: organisational measures that make security safeguards effective (r.6(1)(g)).
What the control means in the app: one maintained document that shows, for every category of personal data:
where it is collected, which services process it, where it is stored (and whether encrypted), who it is
sent to (internal teams and third parties, inside or outside India), why, and how long it is kept.
The map is derived from the code and kept current with every change that adds a field, store or recipient.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Location and format — Default: `docs/dpdp/data-flow-map.md` with a Mermaid diagram plus a table, because it diffs in PRs.
- Retention periods and purposes — come from the organisation's policy; never invent them. Mark unknowns as "TBD — owner".
- Granularity — Default: one row per data category per store/recipient, not per column.

## Rules

- Build the map from code, not memory: entities/tables, request DTOs/forms (collection), outbound HTTP clients, queues, email/SMS/AI providers, file storage, analytics, logs. — why: undocumented flows are usually the integrations nobody remembers.
- Every row names: data category, data principal type, collection point, processing services, store (+ encrypted yes/no), recipients (+ country), purpose, retention, deletion method.
- Include indirect copies: logs, backups, caches, search indexes, exports, email copies (CC), non-prod environments.
- Mark third parties as processor or fiduciary, and cross-border transfers explicitly. — why: s.11 and cross-border rules need exactly this.
- Each row cites the code location it was derived from, so reviewers can re-check it.
- The PR template asks "does this change a personal-data flow?"; if yes, the map is updated in the same PR (control 21).
- Record the "last verified against code" date at the top.

## Implementation steps

1. Collect existing architecture and data-flow docs; treat them as hints, verify against code.
2. Enumerate stores and personal-data fields (entities, migrations, encrypted-field markers).
3. Enumerate outbound flows (HTTP clients, SDKs, email/SMS, AI, storage, webhooks).
4. Fill the table; draw the diagram; list TBDs with owners.
5. Add the PR template question.

## Deliverable

````markdown
# Personal Data Flow Map — <app>
Last verified against code: <date> · Owner: <role>

```mermaid
flowchart LR
  U[Employee browser] -->|HTTPS| GW[API gateway] --> S1[Profile service] --> DB[(Postgres: encrypted PII)]
  S1 -->|enrolment file| INS[Insurer — processor? India]
  S1 -->|claim form text| AI[AI provider — processor, region?]
```

| Category | Principal | Collected at | Services | Store (encrypted) | Recipients (country) | Purpose | Retention | Deletion | Code ref |
|---|---|---|---|---|---|---|---|---|---|
````

## Verify

- [ ] Every entity holding personal data appears in the map.
- [ ] Every outbound integration that sends personal data appears as a recipient.
- [ ] Logs, backups and non-prod copies are covered.
- [ ] Retention and purpose are filled or marked TBD with an owner.
- [ ] "Last verified" date is within the agreed review period.

## Evidence for audit

- The map document with version history.
- A recent PR showing the map updated alongside a data change.
