# Control 19: Provide Downloadable Data (right to access)

**DPDP:** Act s.11 (right to access information), DPDP Rules 2025 r.14 (rights of data principals), r.9 (contact in every rights response)
**Type:** Feature (backend + frontend)
**Bindings:** `callerIdentity`, `personalDataSources`, `sharedWithSources`, `requestRegister`, `fileBuilder`, `selfServicePage`, `privacyNotice`
**Related controls:** 12 Rate limiting, 18 Data correction, 20 DPO display, 27 Data flow map

## Requirement

What the law asks:
- s.11: on request, give the person (a) a summary of their personal data being processed and the processing done on it,
  and (b) the identities of every other data fiduciary and data processor it was shared with, and what was shared.
- r.14(1): prominently publish, on the app/website, HOW to make the request and WHAT identifier is needed.
- r.14(3): publish the grievance response period, not exceeding 90 days. (The client SOP in `DPDP_Governance.csv`
  applies the same 90 days to all rights requests, and `DPDP_DP_Request_Register.csv` expects every request logged.)
- r.9: mention the DPO / contact person's business contact in every response to a rights request.

What the control means in the app: a signed-in user downloads that summary themselves, at any time, as one
file. Self-service resolves the request the instant it is made, but it still counts as a request and is recorded as one.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Data in scope — which tables/entities hold this person's data. Default: everything in the data-flow map (control 27); if none exists, build the list with the user before coding.
- Dependants' data — include data the user provided about others (family members)? Default: yes, because the user supplied it, but confirm.
- File format — xlsx / csv / pdf. Default: xlsx, because multiple tables fit in sheets and non-technical users can open it.
- Delivery — synchronous response vs async job + emailed link. Default: synchronous unless the build takes over ~10 s.
- Register-write failure — block the download or log and continue. Default: log as error and continue, so a logging outage does not deny a legal right.

## Rules

- Identity comes ONLY from the verified token (`callerIdentity`). The endpoint accepts no user id in path, query or body. — why: any id input becomes an IDOR that leaks one person's full profile to another.
- Refuse admin/HR tokens on this endpoint. — why: it is the data principal's right; admins have their own audited exports.
- If the service trusts a gateway to verify the JWT signature, the service MUST NOT be reachable except through that gateway.
- Export from an explicit field allow-list. NEVER spread an entity or `SELECT *`. Exclude passwords, hashes, OTPs, tokens, internal flags, other users' data. — why: new columns added later must not leak into the file silently.
- Read encrypted PII through the layer that decrypts it (ORM entity with field transformers), not raw SQL. — why: raw SQL returns ciphertext.
- Include records still held even if soft-deleted (removed dependants, past enrolments), labelled with status. — why: s.11 covers data being processed; stored is processed.
- The "Shared with" section lists recipient, role, purpose and data categories, derived from this user's actual links (their policies, vendors actually used), not a static global list. — why: s.11(1)(b) asks who THIS person's data went to.
- Record every download in `requestRegister`: type `Access`, user id, identity verified = Y (token), received and resolved timestamps, days to resolve = 0, IP, user agent, trace id. Write it after the file is built. — why: the register is the audit proof for r.14.
- `privacyNotice` states where the data can be downloaded, and the entry point is visible on the user's own profile/privacy page. — why: r.14(1) requires the means to be published prominently.
- The file (or the download screen) shows the DPO / grievance contact (control 20). — why: r.9 requires it in every rights response.
- Provide an offline route for people who cannot sign in (grievance/DPO contact, control 20), logged in the same register and closed within the published period (max 90 days).
- Logs carry ids and counts only, never field values.
- Human-readable output: friendly labels, not column names; date-only fields formatted without timezone conversion. — why: a UTC shift turns a date of birth into the previous day.
- SHOULD: rate-limit the endpoint (control 12) and send `Cache-Control: no-store`. — why: the response is a full PII dump.
- Raw SQL must be parameterised (security-rules 07).

## Implementation steps

1. Settle every item under "Decide before building"; record answers in bindings.
2. Fill `personalDataSources` and `sharedWithSources` from the agreed scope.
3. Backend: `GET <base>/data-export` controller → service reads via allow-lists → `fileBuilder` → `requestRegister`.
4. Frontend: a "Download my data" section on `selfServicePage`. It sends nothing about the user, shows a loading state and a generic error toast.
5. Add the "how to get your data" line to `privacyNotice`.
6. Write the tests under Verify.

## Correct pattern

```typescript
@Get("data-export")
@Header("Cache-Control", "no-store")
async download(@Req() req: Request) {
  const { userId } = readVerifiedClaims(req);          // never req.params / req.query / req.body
  const file = await this.svc.export(userId);          // allow-listed fields, decrypted via entity
  await this.register.record({ type: "Access", userId, resolvedInDays: 0, ip: req.ip });
  return { data: file };                               // { fileName, mimeType, base64 }
}
```

## Bad pattern

```typescript
@Get("data-export/:userId")                             // BAD: anyone can fetch anyone (IDOR)
async download(@Param("userId") id: number) {
  const row = await this.ds.query("SELECT * FROM employee WHERE id = $1", [id]); // BAD: all columns, ciphertext
  return toCsv(row);                                    // BAD: no register entry, no "shared with"
}
```

## Verify

- [ ] Queries are scoped only to the caller's id; a supplied id param is ignored or rejected.
- [ ] Admin/HR token → 403. Unknown user → 404 and no register row.
- [ ] Output contains no password/hash/token/OTP fields and no ciphertext.
- [ ] Soft-deleted dependants and past enrolments appear with a status.
- [ ] "Shared with" lists only recipients linked to this user.
- [ ] Exactly one register row (type Access) per successful download; none on failure.
- [ ] Privacy notice text names where to download the data.
- [ ] The file or download screen shows the DPO / grievance contact.

## Evidence for audit

- Screenshot of the UI entry point and of the privacy-notice line, plus a sample file for a test user.
- The register row for that download (maps to `DPDP_DP_Request_Register.csv` columns).
- A passing test run for the cases above.
