# Category 36: Business Rules and Workflow State Are Enforced on the Server (CWE-602, CWE-840)

**Bindings:** `workflowGuard`, `featureFlagCheck`

A form that hides a button, pre-fills the employee id or caps a date picker is a convenience. The API behind it gets called directly, with any body. Every rule the product relies on (whose record, which state, which limit, which feature is on) has to be checked again where the data is written.

## Rules

- **Subject:** when an action is "on my own behalf" (enrol, submit a claim, update my profile, set my password), take the subject id from the verified token and reject a body id that differs. Acting for someone else (HR, staff) is a separate role branch that checks the caller may act for **that** person's company (categories 29, 32).
- **Workflow state:** every approve / reject / submit / publish action checks, in the same transaction, that:
  - the record is in the state the action expects (e.g. `PENDING`), so a repeat call can't approve twice or re-open a closed item;
  - the caller is the **assigned approver** of the open task, not just someone with the route.
- Write the state change as a conditional update (`UPDATE ... WHERE id = :id AND status = 'PENDING'`) and treat zero rows as a conflict.
- **Approved data is not overwritten** by side doors (imports, AI extraction, bulk upload, sync jobs). Those paths create a draft or new version that goes through the normal approval.
- **Side effects** (creating policies, documents, payouts, emails) run only after the gate passes, never before it or in a path that skips it.
- **Feature flags** that hide a page in the UI must also be checked by the API behind it. A disabled feature returns 404 or 403 from the server.
- **Money and identity fields** that the user must not choose (payee bank account, sum insured, premium, role, status) are derived or verified server-side. A body `roleKey`, `status` or `isApproved` is ignored or rejected unless the caller holds the privilege to set it.
- **Cross-field and range rules** shown in the UI are ported to the server: amounts within the allowed maximum, dates not in the future, end date after start date, percentages 0–100. Field-level bounds and DTO rules live in category 21.
- Keep a list of the client-only rules for each form and close them one by one. A rule that exists only in a form config is a gap.
- **Multi-step flows keep state on the server.** Each step (email OTP verified, terms accepted, payment done, previous wizard page submitted) is recorded server-side with a short expiry and bound to the user or session, and the next step checks it. A "verified" flag held only in the browser is skipped by calling the last step directly.
- **Derived status is invalidated when its inputs change.** Compliance, KYC, sanctions or approval results are tied to the data they were computed from: when a key field changes (registration number, tax id, bank account, legal name), reset the result to pending. Missing data counts as not cleared, and a flagged result blocks until reviewed. Fail closed.
- For approvals, signatures and actions taken on someone's behalf, store both the person acted for and the logged-in user who performed the action (category 46).
- Test: replay each form's request with another user's id, an out-of-range value, a repeated approval and a disabled feature. The server rejects each one.

## Correct pattern

```typescript
async approve(activityId: number, caller: Caller) {
  const task = await this.tasks.findOpen(activityId);
  if (!task || task.assigneeId !== caller.userId) throw new NotFoundException();
  const { affected } = await this.repo.update(
    { id: activityId, status: "PENDING" },
    { status: "APPROVED", approvedBy: caller.userId },
  );
  if (!affected) throw new ConflictException("Not pending");
  await this.afterApproval(activityId); // side effects only after the gate
}

async intimateClaim(dto: ClaimDto, caller: Caller) {
  if (dto.employeeId && dto.employeeId !== caller.employeeId) throw new ForbiddenException();
  if (!(await this.flags.isOn("claimIntimation", caller.companyId))) throw new NotFoundException();
  if (dto.claimAmount > (await this.cover.sumInsured(caller.employeeId))) throw new BadRequestException();
}
```

## Bad pattern

```typescript
await this.repo.update({ id: activityId }, { status: body.statusLid }); // BAD: no assignee or state check
await this.claims.create({ ...body });                                  // BAD: employeeId and bank from the body
await this.configs.save({ policyId, ...extracted });                    // BAD: overwrites an approved config
```
