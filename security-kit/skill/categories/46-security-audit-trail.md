# Category 46: Security Events Are Logged and Kept in One Append-Only Audit Trail (CWE-778, CWE-223, CWE-117)

**Bindings:** `securityAuditLog`, `denialLogger`

When something goes wrong, the first questions are "who granted this role?", "who revoked that access?", "who signed in the CFO's name?" and "who has been probing our admin APIs?". State tables only hold the current value, and per-feature logs all have different shapes, so nobody can answer.

## Rules

- Keep **one append-only security audit table** (or log stream), written by **one** service / helper. No updates or deletes from application code; restrict the DB grants so the app user can only insert and read.
- Record at least: logins and failed logins, lockouts, password and MFA changes, role and permission grants and removals, user and company activation / deactivation, tenant joins and transfers, access revocation, approvals, signatures and other legal actions, config and integration credential changes, data exports.
- Each entry has: timestamp, **acting user** (type + id), the subject (on whose behalf / which record), action, before and after values for changed security fields, result, source IP, user agent and a request / trace id.
- For legal and approval actions (signatures, consents, approvals), store both **"on behalf of"** (the claimed signatory) and **"performed by"** (the logged-in user who submitted it), plus IP and time. A record that names only the signatory can't show who actually acted.
- Log **every authorization denial** (401 / 403 / 404 from an ownership check) at WARN with path, method, caller (type + id or "anonymous"), tenant and IP. Many denials from one caller is an attack in progress.
- Expected failures (expired token, wrong password, validation error) are logged as one line without a stack trace. Stack traces are for unexpected errors.
- Alert on spikes: denials per caller, failed logins per account or IP, role grants outside working hours, bulk exports.
- No secrets or full PII in audit entries (category 42): log ids and field names, not passwords, OTPs, tokens or document contents. Escape user-supplied values so they can't forge log lines (newlines, control characters).
- Writing the audit entry is part of the same transaction as the change, or uses an outbox, so a change can't happen without its entry.
- Retain audit data for the period compliance requires, and protect it from the people it audits (admins can read it, not edit it).
- Test: grant a role, sign on someone's behalf, deactivate a user and call an admin API as a customer. Each one produces exactly one audit or denial entry with the acting user, subject and IP.

## Correct pattern

```typescript
await this.dataSource.transaction(async (tx) => {
  await tx.update(UserRole, { userId: target.id }, { roleKey: dto.roleKey });
  await this.audit.record(tx, {
    action: "ROLE_GRANTED",
    actor: { type: caller.userType, id: caller.userId },
    subject: { type: "USER", id: target.id },
    before: { roleKey: oldRole }, after: { roleKey: dto.roleKey },
    ip: req.ip, traceId: req.traceId,
  });
});

// signature: both identities
await this.signatures.insert({ documentId, onBehalfOf: dto.signatoryId, performedBy: caller.userId, ip: req.ip, signedAt: new Date() });

// guard denial
this.logger.warn({ event: "authz_denied", path: req.path, method: req.method, caller: caller?.id ?? "anonymous", ip: req.ip });
```

## Bad pattern

```typescript
await this.signatures.insert({ documentId, signatoryId: dto.signatoryId }); // BAD: who actually acted is lost
throw new ForbiddenException();                                             // BAD: denial leaves no trace
this.logger.error(err.stack);                                               // BAD: stack trace for an expired token
await this.userRepo.update(id, { roleKey });                                 // BAD: role change with no audit entry
```
