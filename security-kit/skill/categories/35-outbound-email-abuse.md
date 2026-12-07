# Category 35: Email and Notification Endpoints Can't Be Turned Into a Mailer (CWE-284, CWE-200)

**Bindings:** `notificationSender`

An endpoint that sends email, SMS or push on the platform's behalf is a delivery service for anyone who can call it. If the client picks the recipient, the attachments or the target company, a logged-in user can mail other tenants' files to their own inbox, or blast phishing from the platform's trusted sender.

## Rules

- Generic "send a notification" endpoints are **service-to-service only**: not reachable through the public gateway, or behind an internal-caller check. Features that send mail call a feature-specific endpoint that builds the message server-side.
- The server decides **who receives** a message: the record's owner, the company's HR contacts, an address stored on the account. NEVER send to an address taken from the request unless the feature is "share with an address" and that address is validated and audit-logged.
- Attachments are referenced by id and every id is **ownership-checked** against the caller's tenant before it's loaded (category 32). Reject the whole send if any id fails.
- Security options (password-protecting attachments, encryption, watermarking) are **server policy**. NEVER accept a client flag that turns them off (`skipPasswordProtection`, `encrypt: false`).
- Bulk or campaign sends (onboarding mails, reminders, "notify all employees") need a role that may act for **the target company**, and a body `companyId` must match the caller's company unless the caller is staff with an explicit cross-company privilege.
- Rate-limit sends per caller and per target company, and cap recipients per request.
- Sent-message history (recipients, subject, template variables) is personal data: filter by owner or company in the query, and ignore a client-supplied `ownerId` unless the caller is an admin.
- A keyword in the path (`onboarding`, `notification`) must never be a reason to skip the role check (category 25).
- Test: as an ordinary user, send to an outside address with another tenant's attachment id, trigger a bulk mail for another company, and read another user's sent-mail record. All three are rejected and nothing is sent.

## Correct pattern

```typescript
@Post("claims/:id/share-documents")
async shareDocuments(@Param("id") id: number, @Req() req) {
  const claim = await this.claims.findOwned(id, req.user);              // 404 if not the caller's
  const docs = await this.docs.findForClaim(claim.id, req.user.companyId);
  await this.notifier.send({
    to: claim.employee.email,                                           // recipient from the record
    template: "claim-documents",
    attachments: docs.map((d) => d.id),
    protect: true,                                                      // server policy, not a request field
  });
}
```

## Bad pattern

```typescript
@Post("notifications")
send(@Body() dto: SendNotificationDto) {
  return this.notifier.send(dto); // BAD: client sets emailId, attachments[] and skipPasswordProtection
}

this.mailer.sendOnboarding(body.companyId); // BAD: any user mails any company's employees
```
