# Control 20: Show DPO Details (grievance / contact person display)

**DPDP:** DPDP Rules 2025 r.9 (contact information of person to answer questions), r.14(3) (grievance period); Act s.8(9), s.13
**Type:** Feature (frontend + content)
**Bindings:** `contactSource`, `contactDisplayPages`, `rightsResponseTemplates`, `grievanceChannel`, `requestRegister`
**Related controls:** 1 Privacy notice, 3 Consent withdrawal, 18 Data correction, 19 Data export

## Requirement

What the law asks:
- r.9: prominently publish on the website or app the business contact information of the Data Protection
  Officer (if one is required) or of a person who can answer questions about the processing of personal data,
  AND mention that contact in every response to a communication about a data principal's rights.
- r.14(3): prominently publish the period for responding to grievances, not exceeding 90 days.

What the control means in the app: any user, signed in or not, can find the contact name/role, email (and
phone or address if decided) and the grievance response period from a visible place; every rights-related
email, screen and file the app produces carries the same contact.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Who is the contact — a DPO (only if the organisation is a Significant Data Fiduciary or chooses one) or a grievance officer. The organisation decides; never invent a name.
- Single contact vs per tenant/client company — Default: one fiduciary-level contact; per-tenant only if each tenant is a separate fiduciary.
- Contact fields — business email is the minimum. Default: role title + name + business email + response period. Never a personal phone/email.
- Where it appears — Default: footer or "Privacy / Grievance" link on every page (including login), the privacy notice, and every rights response.
- Grievance response period — organisation's SOP value, ≤ 90 days.

## Rules

- The contact is visible without signing in (login page, footer or public privacy page). — why: people who cannot sign in still need it, and r.9 says "prominently".
- Content comes from ONE configurable source (`contactSource`: CMS, config table or settings), not hardcoded per page. — why: officers change; stale contacts on some pages are a common audit finding.
- If the source is empty, show a fallback (fiduciary-level contact) and log a warning; never render an empty section. — why: an empty "DPO Contacts" block is the same as none.
- Every rights response (`rightsResponseTemplates`: consent withdrawal, correction, erasure, export, grievance acknowledgement emails and screens) includes the contact. — why: r.9 second limb.
- Publish the grievance response period next to the contact.
- Use a role mailbox (e.g. `dpo@`, `grievance@`), not an individual's address. — why: continuity, and the officer's personal data is minimised.
- Render contact text as plain text; links only `mailto:` / `https:` (security-rules 03 XSS href).
- If a contact form is offered, it creates a tracked entry in `requestRegister` (type Grievance) with an acknowledgement that repeats the contact and period.
- Grievance form inputs are bounded and validated (security-rules 21) and rate-limited (control 12).

## Implementation steps

1. Settle the decisions; get the actual contact details from the organisation.
2. Add or reuse `contactSource` with fields: role, name, email, phone (optional), address (optional), responsePeriodDays.
3. Render a shared contact component on `contactDisplayPages` (public footer/privacy page, login page, profile/privacy area).
4. Add the contact block to every template in `rightsResponseTemplates`.
5. If `grievanceChannel` is a form, connect it to `requestRegister`.
6. Write the checks under Verify.

## Correct pattern

```tsx
// one source, one component, used everywhere; fallback instead of an empty block
const contact = useGrievanceContact();            // from CMS/config, cached
return (
  <section aria-label="Grievance contact">
    <h2>{contact.role}</h2>
    <p>{contact.name} · <a href={`mailto:${contact.email}`}>{contact.email}</a></p>
    <p>We respond within {contact.responsePeriodDays} days.</p>
  </section>
);
```

## Bad pattern

```tsx
{config?.dpoContacts && <DpoSection data={config.dpoContacts} />}   // BAD: silently absent when unset
<a href={contact.website}>Contact</a>                               // BAD: unvalidated href
"Write to rahul.k@gmail.com"                                         // BAD: personal, hardcoded address
```

## Verify

- [ ] Contact and response period are visible on a public page without signing in.
- [ ] Contact is visible inside the app (profile/privacy area).
- [ ] Every rights response template renders the contact (snapshot or template test).
- [ ] Empty source → fallback contact shown, warning logged.
- [ ] Response period shown is ≤ 90 days and matches the SOP.

## Evidence for audit

- Screenshots: public page, login page, in-app page, one rights-response email.
- The configured contact record (CMS/config export) with date.
- The grievance SOP showing the response period.
