# Control 07: Implement Role-Based Access (people reach only the data and actions their job needs)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control and carried into `04-research-notes.md` (section 9). No other Indian-legal source is cited.
**Type:** Feature
**Bindings:** `permissionCatalogue`, `roleStore`, `roleAssignmentService`, `authorizationGuard`, `scopeResolver`, `fieldPolicy`, `approvalWorkflow`, `accessReviewJob`, `eventLogger`, `sessionInvalidator` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 13 Enable CRUD Logs, 08 Unique IDs Only, 06 Integrate SSO/MFA (control numbers as supplied by the lead)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)) and visibility of access to personal data through logs, monitoring and review (6(1)(c)). Logs of processing are kept for at least one year (Rule 8(3)). These Rules apply eighteen months after publication (Rule 1(2)–(4)).

What the control means in the app: Every permission is given through a role, and every request is checked on the server against it. A request with no matching rule is refused. A role says what a person may do; scope says on whose records. Role changes reach logged-in users within a stated time. Sensitive duties are split between people. Every role change, every refusal and every use of a powerful role is logged with the person who did it. Role holders are reviewed on a schedule. An auditor can see, for any person, which roles they hold, why, and who granted them.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 12). The defaults are proposals, not decisions.

- **D1 Role model** (R-20, R-01, R-02). Options: plain roles / roles plus scope (organisation, branch, team, own records) / attribute-based rules. Default if the team has no preference: roles plus scope, because NIST names role-based or attribute-based schemes without choosing, and most data access depends on whose record it is. The RBAC reference-model structure (hierarchy, constraints) is not confirmed from any source.
- **D2 Super user and leadership bypass** (R-26, R-29, R-31). Options: keep a bypass with every use logged and the holders reviewed / replace it with explicit grants / keep only for named emergency accounts. Default if the team has no preference: keep the bypass for a named, small list of holders with every use logged, because no source forbids it and removing it may stop work; review the list under D8.
- **D3 Routes that skip the check** (R-43, R-44, R-46). Options: none / public routes only, each listed with an owner and reason / any route with a written exception. Default if the team has no preference: public routes only, in a reviewed list, because the sources allow only public resources to be open.
- **D4 Callers that are not people** (service callers, partner portals, scheduled jobs) (R-11, R-17, R-19). Options: each has its own identity and its own permissions / may skip checks with a written exception / out of scope. Default if the team has no preference: each has its own identity and permissions, because a skipped check is an open door for anything that can imitate that caller.
- **D5 How fast a role change takes effect** (R-10, R-22, R-50). Options: live lookup on every request / short token lifetime plus forced re-login on change / forced re-login only. Default if the team has no preference: forced re-login on change plus a token lifetime the team states in minutes, because ASVS asks for immediate effect at L3 and the sources give no number.
- **D6 Who may assign roles** (R-20, R-27). Options: a defined administrator role / administrator plus approval for sensitive roles / two administrators for sensitive roles. Default if the team has no preference: administrator plus a second approver for sensitive roles (those reaching personal data in bulk, or administration), because no source gives an approval process and AC-3(2) supports two-person control for privileged actions.
- **D7 Separation of duties** (R-24, R-25, R-68). Options: a person may approve their own submission / may not / may only when no other approver exists, with the exception logged. Default if the team has no preference: may not, with the exception path logged and reviewed, because AC-5 asks that such duties be identified and separated and no source covers self-approval.
- **D8 Access review** (R-15, R-30, R-53). Options: review of all role holders at a fixed period / review of privileged roles at a shorter period and others at a longer one / event-driven only. Default if the team has no preference: the two-tier period (state both in days), because the sources give no number and ask for review of privileges.
- **D9 Inactive accounts** (R-18). Options: disable after a stated number of days without use / flag for review only. Default if the team has no preference: disable after the stated number of days, because AC-2(3) says to disable inactive accounts.
- **D10 Field-level rules** (R-07, R-14, R-41, R-59). Options: field policy for every personal-data field / for the most sensitive fields / none. Default if the team has no preference: the most sensitive fields first, with masked-by-default display, because ASVS 8.2.3 is L2 and 14.2.6 is L3.
- **D11 Missing record against forbidden record** (R-62). Options: the same answer for both / distinct answers. Default if the team has no preference: the same answer where the existence of a record is itself sensitive (personal data), because the IDOR sheet says so for that case.
- **D12 Target ASVS level** (R-01 to R-14). Options: L1 / L2 / L3. Default if the team has no preference: L2, with the L3 rows (adaptive decisions, intermediary rule, immediate change) listed as targets, because several rows are L2 and the L3 rows need the team's own design.
- **D13 Logging of allowed decisions** (R-33, R-34, R-74). Options: log denials and privileged actions only / also log reads of personal data / log every decision. Default if the team has no preference: denials, privileged actions, role changes and reads of personal data, because Rule 6(1)(c) asks for visibility of access to personal data and the sources warn about volume and personal data in logs.
- **D14 Contextual rules** (R-03, R-04, R-08, R-13). Options: none / step-up for administrators only / full contextual decisions. Default if the team has no preference: step-up for administrator actions, with details in the MFA control, because the L3 rows exist but the ABAC standard was not read.
- **D15 Multi-factor sign-in for privileged roles** (R-36, R-68). Options: required for privileged roles / required for all / handled only in the MFA control. Default if the team has no preference: required for privileged roles, referenced from the MFA control, because IA-2(1) asks for it.
- **D16 Emergency (break-glass) access** (R-17, R-31). Options: none / named accounts, time-limited, every use logged and reviewed. Default if the team has no preference: named accounts, time-limited and reviewed, because AC-2 discussion says emergency accounts are for short-term use.
- **D17 Exceptions.** Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because no source covers it and an auditor will ask.
- **D18 Boundary with other controls.** Options: this control owns permissions and roles, while Auto Logout owns timeouts, OAuth2 owns token rules, CRUD Logs owns log content, MFA owns authentication factors / each control keeps its own rules. Default if the team has no preference: the first, because every rule should have one owner.

## Rules

**Policy and documentation**
- MUST keep a permission catalogue (resource, action) and a role matrix (which role holds which permission), versioned and reviewed. — R-01, R-02, R-52, R-53, R-68
- MUST document which duties need separation and which roles hold them. — R-25
- MUST document who may assign each role and what approval is needed. — R-20, R-27
- MUST list every route or caller that skips the check, with an owner and a reason, and review the list at the period in D8. — R-43, R-46

**Enforcement**
- MUST check every request on the server (gateway, service or both) against an explicit permission. — R-05, R-09, R-23, R-47, R-56
- MUST refuse a request that has no matching rule (deny by default). — R-44, R-46, R-54
- NEVER rely on a hidden button, menu or client-side check as the control. — R-09, R-56
- NEVER take a role, permission or acting identity from request input; take it from the verified session. — R-56, R-61
- MUST apply the same check to every internal path that reaches the same data (other services, jobs, administrative routes). — R-23, R-45, R-55
- MUST NOT infer the privilege of a route from its URL path or method. — R-43
- MUST use one shared authorisation component instead of per-handler checks. — R-44, R-48
- MUST refuse when the check itself fails or cannot be evaluated. — R-57

**Records and fields**
- MUST check access to the specific record on every request, using scope (own, team, branch, organisation) from the verified session. — R-06, R-38, R-39, R-61
- NEVER treat "the id matches the logged-in user" as the whole check. — R-39
- MUST decide which fields a role may read and write, and bind writes only to an allow-list of fields. — R-07, R-41, R-42, R-59
- NEVER allow a client to set role, permission or ownership fields through a normal update. — R-42, R-59, R-60
- MUST return the same answer for missing and forbidden records where existence is sensitive (D11). — R-62
- MUST base access to an object on the permissions of the original caller, not of an intermediary. — R-11

**Roles and accounts**
- MUST assign roles only through the defined administrator roles, with the approval chosen in D6. — R-20, R-27
- MUST give each person an individual account; shared or group accounts only under written conditions. — R-17, R-19, R-37
- MUST remove or change roles when a person leaves or moves, and disable inactive accounts at the period in D9. — R-16, R-18
- MUST give people with administrative roles a separate non-privileged account or role for everyday work. — R-28
- MUST limit privileged and bypass roles to named holders. — R-29, R-26
- NEVER let a request-and-approve pair on a sensitive item be completed by one person unless D7 allows it with a logged exception. — R-24, R-25

**Change takes effect**
- MUST apply a role or permission change within the time chosen in D5, ending the affected people's sessions or tokens as needed. — R-10, R-22, R-50
- MUST record the acting administrator, the person affected, the old and the new roles, and the time for every change. — R-21, R-33, R-34, R-73

**Logging and monitoring**
- MUST log every refusal with who, what, when and where. — R-33, R-34, R-49, R-74
- MUST log every use of a privileged or bypass role. — R-31
- NEVER write tokens, role lists in full, or personal data into authorisation logs beyond what the log rules allow. — R-57 and the CRUD logs notes
- MUST alert on repeated refusals and on changes to privileged roles. — R-20, R-35, R-49

**Review**
- MUST review role holders and privileged accounts at the period in D8, record the outcome and remove roles no longer needed. — R-15, R-30, R-53
- MUST give the application's database account only the privileges it needs. — R-66

**Testing**
- MUST keep automated tests that cover, for each role, an allowed call, a denied call, an escalation attempt and a record owned by someone else; the build MUST fail when they fail. — R-40, R-51, R-52, R-64, R-65, R-69, R-70
- MUST test that a route outside the permission catalogue is refused. — R-44, R-46
- Related: SQL in privilege lookups follows the SQL injection control; log content follows the CRUD logs control; token rules follow the OAuth2 control.

## Implementation steps

1. Inspect the target project and report its stack: how roles and permissions are stored, where requests are checked, how scope is computed, how roles reach the session, how approvals work. Resolve the bindings in `.dpdp-kit/project-bindings.md`. Ask the Decide questions and record the answers.
2. Build or confirm the permission catalogue and role matrix (`permissionCatalogue`, `roleStore`). Write the matrix as a file the tests read.
3. Put the authorisation check in one place (`authorizationGuard`) that every route and internal path uses, with deny by default. List the routes that skip it and record owners and reasons.
4. Add record-level checks through `scopeResolver`. Take identity and scope from the verified session only.
5. Add field policy (`fieldPolicy`) for reads and an allow-list for writes.
6. Restrict role assignment to defined administrator roles (`roleAssignmentService`). Add the approval from D6. Record the acting administrator on every change.
7. Make role changes take effect as chosen in D5 (`sessionInvalidator`).
8. Add separation of duties to approvals (`approvalWorkflow`) as chosen in D7.
9. Log refusals, role changes and privileged use through `eventLogger`; add alerts on repeats and privilege changes.
10. Add the scheduled review and the inactive-account rule (`accessReviewJob`). Register exceptions under D17.
11. Write the tests listed under Rules and make the build fail on them.
12. Produce a compliance report (rule, status, file).

## Correct pattern

```typescript
// One check, used by every route. No rule means refuse.
async function authorize(session, resource, action, recordId) {
  const rule = permissionCatalogue.find(resource, action);
  if (!rule) return deny("no rule");                          // deny by default
  if (!roleStore.hasPermission(session.userId, rule)) return deny("no permission");
  if (recordId) {
    const scope = scopeResolver.forUser(session.userId, rule);   // from the verified session
    if (!(await scope.allows(resource, recordId))) return deny("out of scope");
  }
  return allow();
}

// Wrap it once; denials are logged with who, what and where.
function guarded(handler, resource, action) {
  return async (req) => {
    const decision = await authorize(req.session, resource, action, req.params.id);
    if (!decision.allowed) {
      eventLogger.warn("access_denied", { who: req.session.userId, resource, action });
      return respond(403);
    }
    return handler(req);
  };
}

// Writes bind only to allow-listed fields; role fields are never in the list.
const EDITABLE = ["displayName", "phone"];
const changes = pick(req.body, EDITABLE);
```

## Bad pattern

```typescript
// BAD: a route that skips the check because it was added to a bypass list and never reviewed
if (BYPASS_ROUTES.includes(req.path)) return next();

// BAD: trusting a role sent by the client
if (req.body.role === "admin") return next();

// BAD: only checking that the id belongs to the logged-in user, then reading any record by id
const record = await db.find(req.params.id);   // no scope check

// BAD: binding the whole request body, so a caller can add "roles"
Object.assign(user, req.body);

// BAD: fixed identity in an admin handler
const actingUserId = 1;

// BAD: a guard that reads a different field name from the one the session carries,
// so it never matches and never refuses
if (session.role !== "admin") return deny();   // session only has "roles"
```

## Verify

- [ ] A request to a route with no rule in the catalogue is refused.
- [ ] A request for each protected route by a person without the permission returns a refusal, for every role in the matrix.
- [ ] Each route that skips the check appears in the documented list with an owner and reason, and no other route skips it.
- [ ] A person outside a record's scope cannot read, change or delete it by changing the id (read, create, update, delete, export).
- [ ] A body that adds role, permission or owner fields to a normal update is ignored or rejected.
- [ ] Removing a role from a logged-in person ends or restricts their access within the time chosen in D5.
- [ ] A role or permission cannot be assigned by a person who does not hold the administrator role (and approval if D6 requires it).
- [ ] One person cannot request and approve a sensitive item, unless D7 allows it with a logged exception.
- [ ] Every role change shows the acting administrator, the person affected, old and new roles and time.
- [ ] Every refusal and every use of a privileged or bypass role appears in the logs with who, what and when, and no tokens appear.
- [ ] Hiding the button in the interface does not allow the call: calling the route directly is refused.
- [ ] Calling the route with a different HTTP method, or an administrative path as a normal user, is refused.
- [ ] A person who left or moved has no old roles; an inactive account is disabled after the period in D9.
- [ ] The access review ran in the last period and its outcome is recorded.
- [ ] Automated tests for each role (allow, deny, escalation, other person's record) pass, and a failing test fails the build.
- [ ] Edge: a service or job caller cannot reach personal data it has no permission for.
- [ ] Edge: a failure inside the authorisation check results in a refusal.

## Evidence for audit

- The permission catalogue and role matrix, with version history.
- The list of routes and callers that skip the check, with owners, reasons and review dates.
- Role assignment records (who granted what to whom, when, with approvals).
- Sample logs showing a refusal, a role change and a privileged action.
- Access review records with outcomes and removals.
- The register of exceptions (D17) and the decision record for D1 to D18.
- Test run showing the allow, deny, escalation and out-of-scope cases passing.
- The compliance report from the last implementation step.