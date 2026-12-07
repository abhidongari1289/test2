# Category 32: Every Object Lookup Checks Ownership (IDOR, CWE-639)

**Bindings:** `ownershipScope`, `callerContext`

Role checks say **which routes** a user may call, not **which records**. If a handler loads `document 1234` because the request asked for it, any user with that route can read every tenant's documents by counting ids.

## Rules

- Every read, update, delete or download by id MUST be scoped to the caller: filter by their company / organisation / tenant / owner in the **same query** (`WHERE id = :id AND company_id = :callerCompany`), or load the record and compare before returning anything.
- The caller's tenant and user id come from the **verified token**, never from the body, query or a header (category 29). A body field that "overrides" a token value (`dynamicFields.userEmail`) is the same bug.
- Ids in the request (`accountId`, `orderId`, `documentIds[]`) are only a request: check each one belongs to the caller. For bulk endpoints, check **every** id, and reject the whole request if any fails, so the response doesn't reveal which ids exist.
- Checks must cover **every path** to the object: portal and admin routes, single and bulk download, preview, export, and the "related" lookups (a document reached through an order or a case).
- Sequential integer ids make enumeration trivial. Ownership checks are still required with UUIDs; they're not a substitute.
- Admin or cross-tenant access is an explicit role branch with its own check, not the absence of a filter.
- Keys that select an integration, feature or template from the request (`appKey`, `integrationId`, `templateKey`) are scoped too: check that the caller's company has that integration enabled and that their role may use it, before loading its config.
- Return 404 (not 403) for objects outside the caller's scope, so existence isn't revealed.
- Fail closed: if the caller's tenant or the record's tenant can't be resolved (null company, missing join), deny. A check written as `if (company && company !== caller.company) deny` lets every unresolved record through.
- **Authorise at time of use.** Re-check ownership, entitlement and account status when the file is downloaded or the action runs, not only when the request, link or job was created. A download id, share link or queued job created before a product was removed or a user was deactivated must stop working.
- When an entitlement is removed, revoke the links and pending requests that depend on it, and give links a short expiry.
- Test: user A requests user B's record by id (single and bulk), and gets 404, not B's data.

## Correct pattern

```typescript
async getDocument(id: number, caller: Caller) {
  const doc = await this.repo.findOne({ where: { id, companyId: caller.companyId } }); // scoped in the query
  if (!doc) throw new NotFoundException();
  return doc;
}

async bulkDownload(ids: number[], caller: Caller) {
  const docs = await this.repo.find({ where: { id: In(ids), companyId: caller.companyId } });
  if (docs.length !== new Set(ids).size) throw new NotFoundException(); // any foreign id fails the request
  return zip(docs);
}
```

## Bad pattern

```typescript
const doc = await this.repo.findOne({ where: { id: body.documentId } });     // BAD: any tenant's document
const acct = await this.accountRepo.findOne({ where: { id: body.accountId } }); // BAD: id from the request
const email = body.dynamicFields?.userEmail ?? req.user.email;               // BAD: body overrides the token
```
