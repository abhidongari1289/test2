# Control 12: Enable Rate Limits (stop one client from guessing, scraping or flooding the service)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-60, R-61, R-63 and R-64. Re-check them against the official text before sign-off. Rule 6(1)(d) (continued processing) is a possible further link and is left to decision D9. The breach-notification provisions are not cited because they have not been opened (R-65, TO VERIFY).
**Type:** Feature
**Bindings:** `rateLimiter`, `counterStore`, `clientAddressResolver`, `limitPolicyRegistry`, `lockoutService`, `captchaGuard`, `ruleConfigStore`, `eventLogger`, `alertSink`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, 11 OAuth2 and Token-Based Protection, NN Access control and roles, NN Audit logging and retention (numbers to be assigned by the kit)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect and investigate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not mention rate limits. This control is one technical safeguard that supports the duty, and the mapping to Rule 6(1) clauses is an interpretation to confirm with legal advice.

What the control means in the app: Every route has a documented limit on how often one client can use it. The limit counts the right thing (the account, the recipient, the address, or a combination), uses a client address that the caller cannot choose, and refuses with a clear `429` answer. Sign-in, one-time codes, password reset and message sending have their own tighter limits. A failed counter store or a missing rule never switches protection off without an alert. Page size, request size and costly operations are capped. An auditor can see the policies, the settings, the refusals in the log, and test results including bypass attempts.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 11). The defaults are proposals, not decisions.

- **D1 Numbers per route class** (R-09 to R-14, R-23, R-37). Options: the team sets a count and window for each class (public sign-in, one-time codes, reset mail, authenticated reads, exports, message sends) from its own risk assessment / start from the values already in use for public routes and tighten after load data / use the source ceilings as targets. Default if the team has no preference: set each class from the team's own assessment, starting from the current public-route values and tightening with load data, because no source gives request-rate numbers (NIST's 100 failed attempts is only an upper bound).
- **D2 When the limiter's store or rules are unavailable** (R-21, R-51). Options: deny on every route (fail closed) / allow on every route with an alert (fail open) / deny on sensitive classes (sign-in, one-time codes, reset, data reveal) and allow elsewhere with an alert. Default if the team has no preference: the third option, because it keeps the guarded flows protected while limiting the outage for the rest. No source covers a limiter's own failure.
- **D3 Lockout design** (R-05, R-23, R-24, R-44, R-48, R-50, R-54). Options: lock until an administrator unlocks / temporary lock that releases by itself / growing wait after each failure / bot challenge before locking. Default if the team has no preference: a growing wait plus a temporary lock that releases by itself, with administrator unlock still available, because NIST allows growing waits and ASVS asks that the design avoids malicious lockout.
- **D4 What to count** (R-23, R-46, R-48, R-50, R-53). Options: address only / account only / address and account, plus recipient for message sends. Default if the team has no preference: address and account together, plus recipient for message sends, because address limits alone are not enough and account counters alone are bypassed by spreading across accounts.
- **D5 Source of the client address** (R-16, R-17, R-34). Options: the outer proxy overwrites the forwarded header / the application counts a configured number of trusted hops / both. Default if the team has no preference: both, because ASVS asks that users cannot override proxy headers and that the application use a trusted field.
- **D6 Where limits are enforced** (R-17). Options: at the gateway only / at the gateway and in each service that can be reached another way / in each service only. Default if the team has no preference: the gateway plus any service reachable without it, because calls that skip the gateway skip its limits.
- **D7 Role of CAPTCHA** (R-44, R-47). Options: an extra layer only / counts as a limit control / not used. Default if the team has no preference: an extra layer only, because OWASP calls it defence in depth and says it does not help against denial of service.
- **D8 Default rule for routes without a named rule** (R-03, R-37). Options: a generous default for all routes / limits only on named sensitive routes / none. Default if the team has no preference: a generous default for all routes, with tighter named rules, because the API Top 10 asks for rate limiting and unlimited routes are open to scraping and overload.
- **D9 Target ASVS level and Rule 6(1)(d) link** (R-05, R-03, R-62). Options: L1 / L2 / L3; and whether to cite Rule 6(1)(d) for overload protection. Default if the team has no preference: L2, and cite 6(1)(b) and 6(1)(c) only, because several of the rows are L2 and the (d) link is an interpretation.
- **D10 Answers for locked, unknown and wrong-credential cases** (R-08, R-49, R-57). Options: identical answer in every case, with the owner notified through another channel / a distinct "locked" answer / distinct only after a verified second step. Default if the team has no preference: identical answers with an out-of-band notice to the owner, because OWASP says a generic answer is a must and ASVS 6.3.8 asks that valid users cannot be deduced.
- **D11 Email codes as an authentication factor** (R-27). NIST says email SHALL NOT be used for out-of-band authentication. Options: keep email codes and record the accepted risk / move to another factor / restrict email codes to low-risk flows. Default if the team has no preference: refer the question to the owner of authentication policy and apply the limits in this control regardless, because the choice is outside this control.
- **D12 Failed attempts across new codes** (R-27). Options: the failed-attempt count is per account and a new code does not reset it / per code, as today. Default if the team has no preference: per account and not reset by a new code, because NIST says a new secret SHALL NOT reset the count.
- **D13 Headers on a refusal** (R-31, R-32, R-33). Options: `Retry-After` only with the true time left / `Retry-After` plus the older `X-RateLimit-*` headers / `Retry-After` plus the draft `RateLimit` headers. Default if the team has no preference: `Retry-After` only, because the draft is not yet a standard and the older names are not standardised.
- **D14 Spending limits for paid message providers** (R-40). Options: required in this control (limit or billing alert) / handled in cost management. Default if the team has no preference: required here as at least a billing alert, because the API Top 10 uses an SMS-bill example.
- **D15 Tests for bypassing limits** (R-59). Options: write the steps ourselves from the weakness entries (CWE-348, CWE-290) / wait for WSTG Latest 16.6 to be read / both. Default if the team has no preference: write the steps ourselves and read 16.6 later, because no WSTG v4.2 test covers address spoofing.
- **D16 NIST sources** (section 2 of the notes). Options: cite only the pages read (800-63B-4 Sections 3 and 6) / wait until 800-63B-4 Section 4 and 800-53 AC-7 and SC-5 are read. Default if the team has no preference: cite only what was read and mark the rest TO VERIFY.
- **D17 Machine clients and API keys** (R-16, R-41). Options: separate limits per key, with the key validated before it is used as a counter key / treat machine clients like users / out of scope. Default if the team has no preference: separate limits with the key validated first, because an unvalidated header value lets a caller invent new counters.
- **D18 Boundary with other controls.** Options: this control owns every request-count, page-size and body-size limit, including those on token and sign-in routes, while Auto Logout owns session timeouts and OAuth2 owns token rules / each control keeps its own limits. Default if the team has no preference: the first, because every number should have one owner.
- **D19 Costly operations** (R-18, R-19). Options: a per-user cap on concurrent exports and reports / queue and process later / document only. Default if the team has no preference: a per-user cap with a queue, because ASVS 15.1.3 gives limits on parallel processes as an example.
- **D20 Exemptions.** Options: none / health checks only / named callers with a written reason and their own lower limit. Default if the team has no preference: health checks only, with any other exemption approved under D21, because every exemption is a gap an attacker can use.
- **D21 Exceptions.** Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because no source covers this and an auditor will ask.
- **D22 Log retention for limiter and lockout events** (R-63, R-67). Options: follow the decision made for Auto Logout / 365 days / 180 days. Default if the team has no preference: the Auto Logout decision, so session, token and limiter events share one period. Confirm whether these events count as "logs of processing".

## Rules

**Policy and inventory**
- Every route MUST belong to a route class that has a documented limit policy: what is counted, the count, and the window. (R-01, R-02, R-18)
- Limits MUST be implemented as documented. (R-02)
- A default limit MUST apply to every route that has no named rule. (R-03, R-37; see D8)
- Sign-in, one-time code, password reset and message-sending routes MUST each have a named limit that is tighter than the default. (R-05, R-14, R-38, R-50)
- Limit values MUST be held in configuration and MUST be changeable without a code release. (R-01; see assumption A-08)

**What is counted**
- Failed sign-ins MUST be counted per account as well as per address. (R-23, R-26, R-48; see D4)
- An address-based limit MUST NEVER be the only protection for sign-in. (R-46)
- One-time code sends MUST be limited per recipient as well as per address. (R-38, R-40, R-53; see D4)
- One-time code checks MUST be counted per account, and a new code MUST NEVER reset the failed-attempt count. (R-14, R-27; see D12)
- A resend cooldown MUST be enforced on the server. (R-38, R-52)
- The counting method and the burst allowed at a window boundary MUST be documented. (R-01, R-46)

**Client address and route matching**
- The client address used for limits MUST come only from a field set by a trusted proxy. (R-16, R-17; see D5)
- A forwarded-address header supplied by the caller MUST NEVER be trusted unless a trusted hop set it. (R-16, R-34)
- A header supplied by the caller MUST NEVER switch off a limit or a resource control such as the request timeout. (R-16, R-42)
- A counter key MUST NEVER be built from a caller-supplied value that has not been validated. (R-16, R-41; see D17)
- Route matching MUST treat letter case, trailing and doubled slashes, query strings and encoded characters the same way as the service that receives the request. (R-59; see assumption A-09)

**Refusals and answers**
- A refused request MUST receive status `429`. (R-31)
- A `429` response MUST include `Retry-After` with the true remaining wait. (R-31, R-32; see D13)
- A `429` response MUST NEVER be cached. (R-31)
- The answers for a locked account, an unknown account and a wrong credential MUST be identical in status, message and timing. (R-08, R-49, R-57; see D10)
- The account owner MUST be told through a separate channel when the account is locked or suspicious attempts are seen. (R-07; L3, see D9 and D10)
- A lockout MUST NEVER be permanent unless the real user has a recovery path. (R-05, R-24, R-44, R-48; see D3)
- A forgotten-password request MUST NEVER lock an account. (R-50)
- A refusal message MUST NEVER reveal whether an account exists. (R-08, R-49, R-50)

**Failure and availability**
- When the counter store is slow or down, the system MUST follow the decision in D2 and MUST raise an alert. (R-21, R-51)
- The system MUST NEVER run silently with no rules loaded. (R-21, R-51)
- The wait for the counter store MUST have a fixed upper bound. (R-42)
- All instances that serve the same route MUST share one counter. (see assumption A-10)

**Resource limits**
- Every list route MUST cap the page size. (R-39)
- Every route MUST cap the request body size, and uploads MUST have size and type limits. (R-36, R-43)
- Costly operations (exports, reports, bulk lookups) MUST have their own limits and a per-user concurrency cap. (R-18, R-19, R-37, R-42; see D19)
- A request timeout MUST apply to every caller. (R-42, R-43)
- Providers that charge per message MUST have a spending limit or a billing alert. (R-40; see D14)
- Machine clients (partner keys, service accounts) MUST have limits separate from user limits. (R-41; see D17)

**Layers and enforcement**
- Limits MUST be enforced at every entry point that can be reached without the gateway. (R-17; see D6 and assumption A-11)
- CAPTCHA MUST NEVER replace a rate limit. (R-44, R-47; see D7)

**Administration**
- Limit rules MUST be changeable only by authorised administrators, each change MUST be audited, and each value MUST be checked against a documented minimum and maximum. (R-60, R-61; see assumption A-12)
- An exemption MUST name the caller and the reason, and the exempt caller MUST still have its own limit or credential check. (see D20 and assumption A-13)

**Logging and monitoring**
- Every refusal and lockout MUST be logged with the route class, the counter key type, the rule and the time, with no personal data or secrets. (R-20, R-51, R-61)
- A spike in refusals MUST raise an alert. (R-51)
- Limiter and lockout logs MUST be kept for at least one year, and at least 180 days within India. (R-63, R-67; see D22)
- Window counting and log times MUST use synchronised server clocks. (R-66)

**Clients**
- A client MUST read `Retry-After`, show a clear message, and MUST NEVER retry automatically before the wait has passed. (R-31, R-33; see assumption A-14)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks, the gateway or proxy chain, every place a limiter or lockout exists, the counter store and what happens when it is down, how the client address is found, which routes have rules and which do not, how one-time codes and message sends are limited, how paged and costly routes are capped, how rules are managed, and what is logged. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build the **route inventory**: every route and channel, grouped into classes by risk (public sign-in, one-time codes, reset, token and refresh, data lookup, search, export, upload, messaging, public pages, machine clients).
3. Write a **limit policy** for each class in `limitPolicyRegistry` (what is counted, count, window, burst, refusal behaviour, owner), using D1, D4 and D8.
4. Build `clientAddressResolver` following D5, so only a trusted hop can set the address, and make every limit, lockout and log use it.
5. Build or adjust `rateLimiter` and `counterStore`: one shared counter for all instances, a bounded wait, the counting method from the policy, route normalisation, and the failure behaviour from D2 with an alert.
6. Build `lockoutService` following D3 and D10: per-account counting, growing waits or temporary lock, identical answers, notification to the owner, and an unlock path.
7. Add per-recipient limits and a server-side cooldown to one-time code and message sends, count failed codes per account without resetting on a new code (D12), and set spending limits or alerts for paid providers (D14).
8. Add page size caps, body and upload size caps, request timeouts and per-user concurrency caps for costly operations (D19).
9. Return `429` with `Retry-After` (D13), never cache it, and make clients handle it without automatic retry.
10. Put rule management behind administrator-only access in `ruleConfigStore`, validate values against minimum and maximum, and audit every change.
11. Send refusals and lockouts to `eventLogger` without personal data, wire spike alerts to `alertSink`, and set retention from D22.
12. Add a default rule for every route without a named rule (D8), and record every exemption under D20 and D21.
13. Turn each line under "Verify" into an automated or manual test, including the bypass tests.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D22 and a list of rules marked "pending decision". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// Only a trusted proxy hop may tell us the address.
function clientAddress(req: Req, trustedHops: number): string {
  const chain = (req.headers["x-forwarded-for"] ?? "").split(",").map(s => s.trim()).filter(Boolean);
  const idx = chain.length - trustedHops;             // count from the proxy side, not from the caller side
  return (idx >= 0 ? chain[idx] : req.socket.remoteAddress) ?? "unknown";
}

// Count what matters: the account and the address, and the recipient for sends.
async function checkSignIn(req: Req, accountId: string | null, policy: Policy) {
  const keys = [`addr:${clientAddress(req, TRUSTED_HOPS)}`];
  if (accountId) keys.push(`acct:${accountId}`);
  for (const key of keys) {
    const { count, secondsLeft } = await counterStore.hit(`signin:${key}`, policy.windowSeconds);
    if (count > policy.limit) {
      log.refusal({ cls: "signin", keyType: key.split(":")[0], rule: policy.id });   // no personal data
      throw tooMany(secondsLeft);                                                    // 429 + Retry-After
    }
  }
}

// A store failure on a sensitive class denies and alerts (D2).
try { await checkSignIn(req, accountId, policy); }
catch (e) {
  if (isStoreFailure(e)) { alert("limiter-store-down"); if (policy.sensitive) throw serviceBusy(); }
  else throw e;
}

// Same answer for locked, unknown and wrong credentials.
function signInFailed(): never { throw unauthorized("Sign-in failed. Check your details and try again."); }

// Cap the page size.
const pageSize = Math.min(Math.max(Number(query.limit) || DEFAULT_PAGE, 1), MAX_PAGE);

// Server-side cooldown and per-recipient cap for sending a code.
if (await counterStore.hit(`otp-send:${recipientHash}`, 3600).count > MAX_SENDS_PER_HOUR) throw tooMany(secondsLeft);
```

## Bad pattern

```typescript
// BAD: the first value of a header the caller controls decides who they are.
const ip = req.headers["x-forwarded-for"].split(",")[0];     // BAD: the caller can send any value

// BAD: the limiter allows everything when anything goes wrong, and says nothing.
try { count = await store.incr(key); } catch { return true; }  // BAD: silent fail open

// BAD: the rule only matches one exact spelling of the path.
if (rules[req.path] /* "/login" */) { /* BAD: "/LOGIN" and "//login" go uncounted */ }

// BAD: only the address is counted, so rotating addresses beats it.
count = await store.incr(`signin:${ip}`);                    // BAD: no account counter

// BAD: the lock never lifts, so anyone can lock a real user out.
if (failures >= 5) { account.locked = true; }               // BAD: only an administrator can undo it

// BAD: a different answer for each case reveals which accounts exist.
if (locked) return res.status(423).send("Account locked");   // BAD: confirms the account exists
if (!user)  return res.status(404).send("No such user");     // BAD

// BAD: the resend wait lives only in the browser.
resendButton.disabled = true; setTimeout(enable, 60000);     // BAD: a script calls the API directly

// BAD: an unvalidated header value becomes the counter key.
const key = `apikey:${req.headers["x-api-key"]}`;            // BAD: a new value per request is a new counter

// BAD: the caller sets the page size without limit.
const limit = parseInt(req.query.limit);                     // BAD: limit=1000000
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Keep request counts small, never run against production, and stop if a test starts to degrade the environment.

- [ ] Sign-in attempts above the limit from one address are refused with `429` and a `Retry-After` header. (positive)
- [ ] The `Retry-After` value equals the time left in the window and not the whole window. (positive, edge)
- [ ] The `429` response is not cached. (negative)
- [ ] Sending a different forwarded-address header on each request does not give a fresh allowance. (negative)
- [ ] A request sent straight to a service, bypassing the gateway, is not reachable from outside or is limited the same way. (negative)
- [ ] Case variants, a trailing slash, a doubled slash, an added query string and encoded characters in the path are counted in the same bucket. (negative, edge)
- [ ] A burst at the end of one window and the start of the next stays within the documented burst allowance. (edge)
- [ ] With the counter store stopped, sensitive routes follow the decision in D2 and an alert fires. (negative)
- [ ] With the rule set empty or unreadable, the system alerts and does not run silently without limits. (negative)
- [ ] Two gateway instances share one counter. (edge)
- [ ] A refused request is logged with route class, key type, rule and time, and without the body or personal data. (positive)
- [ ] A spike of refusals raises an alert. (positive)
- [ ] Five wrong passwords for a test account trigger the documented lockout behaviour. (positive)
- [ ] The correct password is refused while the account is locked, and works after the documented release or unlock. (positive, edge)
- [ ] Failing five times from a different address does not leave the real user locked out for longer than the policy allows. (negative)
- [ ] Spreading failures for one account across many addresses (and forged address headers) still triggers the account limit. (negative)
- [ ] The answers for a locked account, an unknown account and a wrong password are identical in status, message and timing. (negative)
- [ ] A forgotten-password request does not lock the account. (negative)
- [ ] The account owner receives a notice through a separate channel when the account is locked. (positive)
- [ ] Two one-time code requests one second apart through the API are refused by the server-side cooldown. (negative)
- [ ] Twenty code requests for one recipient from different addresses are stopped by the per-recipient limit. (negative)
- [ ] After five wrong code entries, requesting a new code does not reset the failed-attempt count for the account. (negative)
- [ ] A one-time code retry by a real user within normal use is not refused. (positive, edge)
- [ ] With CAPTCHA switched off, the rate limits still hold. (negative)
- [ ] An authenticated list, search and export route is limited according to its class, and a default rule applies where none is named. (negative)
- [ ] A list request with a very large `limit` is capped or rejected. (negative)
- [ ] A request body above the cap is refused, and an upload above the size or type limit is refused. (negative)
- [ ] A second concurrent export by the same user is queued or refused according to the policy. (negative, edge)
- [ ] A caller-supplied header cannot remove the request timeout or any other limit. (negative)
- [ ] A new `x-api-key`-style header value on every request does not create a fresh allowance. (negative)
- [ ] Requests with a machine client key are counted separately from user requests. (positive)
- [ ] The rule management interface refuses an ordinary user, validates minimum and maximum values, and writes an audit entry for each change. (negative, positive)
- [ ] An exemption exists only for a named caller with a recorded reason, and the exempt caller still has its own limit or credential check. (positive, edge)
- [ ] The screen shows a clear message on `429` and does not retry automatically before the wait has passed. (positive)
- [ ] Spending limits or billing alerts exist for each paid message provider. (positive)
- [ ] Limiter and lockout logs are kept for the documented period, and server clocks are synchronised. (positive)
- [ ] The route inventory lists every route found by searching the code, and each has a class and a policy. (edge)

## Evidence for audit

- The route inventory and limit policy for each class, with owners and the reasoning for each number.
- The recorded answers to D1 to D22 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with request and response captures (secrets removed), including the bypass tests.
- The proxy chain description and a capture showing which hop sets the client address.
- The limiter configuration export (rules, values, minimum and maximum) and the change audit trail.
- A capture of the `429` response showing status, `Retry-After` and no caching headers.
- A sample of refusal and lockout log lines (no personal data) and the alert rule with a recorded test alert.
- The retention setting for limiter and lockout logs and the clock synchronisation setting.
- The page, body and upload size settings and the timeout setting for each service.
- Spending limits or billing alerts for paid message providers.
- The exemption list and the exceptions register, if any (D20, D21).
- A screenshot of the screen message shown on `429`.