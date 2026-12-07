# Control 09: Auto Logout (end the session when it is no longer safe to keep open)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), 6(1)(c), 6(1)(e) and Rule 8(3). Commencement per Rule 1: Rules 6 and 8 take effect 18 months after 13 Nov 2025 (about May 2027). Rows verified against the official Gazette PDF, not client summaries (see `04-research-notes.md`, R-52, R-53, R-54, R-70).
**Type:** Feature
**Bindings:** `sessionStore`, `credentialIssuer`, `authGuard`, `clientCredentialStore`, `timeoutConfig`, `eventLogger`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`. That file does not exist in this repo yet.)
**Related controls:** NN Access control and roles, NN Audit logging and retention, NN Re-authentication for sensitive actions, NN Concurrent sessions (numbers to be assigned by the kit; the last two may be owned by other tasks, see DP-08)

Full detail, requirement IDs and sources: `AUTO-LOGOUT-STANDARD.md` (the "AL-" IDs below point into it).

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list, which includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) separately requires logs of processing to be kept for at least one year. Breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The Act does not use the words "auto logout"; this control is one safeguard that supports the duty.

What the control means in the app: A signed-in session ends by itself after a period of no user activity and after a maximum total lifetime. The server, not the browser, decides this. After logout or timeout, none of the session's credentials (including renewal credentials) work, and nothing readable is left on the device. An auditor can see timeouts configured and justified, session events in the logs, and test evidence for replay after logout.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".

- **DP-01 Timeout values.** Options: Tier H (health, finance, identity, admin roles) idle 5 min and absolute 4 h; Tier S (everything else) idle 15 min and absolute 8 h. Default if the team has no preference: the tier values above, because they sit inside the OWASP and NIST ranges. Hard maximums: idle 60 min, absolute 12 h. These are proposals, not decided values.
- **DP-02 Warning and the absolute timeout.** Options: the warning can extend the idle timeout only / the warning can also extend the absolute timeout. Default if the team has no preference: idle only, because the absolute timeout is a security limit.
- **DP-03 Log retention.** Options: treat session events as "logs of processing" and keep 365 days / keep 180 days. Default if the team has no preference: 365 days, because it satisfies every source. Confirm with legal.
- **DP-04 When a session check cannot be completed.** Options: deny access (fail closed) / allow access (fail open). Default if the team has no preference: deny, because an outage must not switch the control off. This trades availability for security.
- **DP-05 Multiple tabs.** Options: logout or timeout in one tab ends all tabs of the session / each tab is its own session. Default if the team has no preference: end all tabs, because it is the safer reading of one sign-in.
- **DP-06 Logout request trust.** Options: the credential alone identifies the session / credential plus a client-supplied identifier. Default if the team has no preference: the credential alone, because a client-supplied identifier can be forged.
- **DP-07 Assurance target.** Options: ASVS L2 with NIST AAL2 / ASVS L3 with NIST AAL3. Default if the team has no preference: L2 and AAL2, because it is the baseline for sensitive data.
- **DP-08 Ownership.** Confirm whether concurrent-session limits and re-authentication for sensitive actions belong to other controls. Default if the team has no preference: other controls, and this one only documents the policy.

## Rules

- The server MUST enforce an idle timeout and an absolute timeout on every authenticated request. — why: a client timer can be stopped or edited (AL-FR-01, AL-FR-02, AL-SEC-01)
- The absolute timeout MUST NOT be moved later by activity, renewal or extension. (AL-FR-02, AL-FR-04, AL-SEC-25)
- Only deliberate user interaction MUST reset the idle timer. Polling, keep-alive and credential renewal MUST NOT. — why: otherwise an idle session never ends (AL-FR-06)
- Timeout values MUST come from configuration, be validated at start-up, and be documented with a justification. Zero, negative, blank or non-numeric values MUST be rejected. (AL-SEC-11, AL-CFG-02, AL-CFG-03)
- The client and the server MUST read each timeout from the same configured source. (AL-SEC-29)
- Server-side invalidation MUST NOT depend on the client sending a logout request. — why: a local guard can cancel that request (AL-SEC-03)
- On logout or timeout, the server MUST reject every credential of the session, including the renewal credential, for both use and renewal. (AL-SEC-04, AL-SEC-07)
- Renewal MUST re-check both timers and the termination state, and MUST NOT issue a credential that expires after the absolute timeout. (AL-SEC-07, AL-SEC-25)
- Renewal credentials MUST be rotated on each use or bound to the client. A reused rotated credential MUST revoke the session. (AL-SEC-08)
- A logout request MUST end only the session proven by its own credential. The server MUST NOT trust a client-supplied user id or fall back to a default account scope. (AL-SEC-20, pending DP-06)
- Session checks MUST deny access when they cannot be completed, and MUST raise an alert. (AL-SEC-10, pending DP-04)
- Session credentials MUST NOT be stored where page scripts can read them. (AL-SEC-12)
- Cookie credentials MUST be HTTPS-only and SHOULD be HttpOnly and SameSite Lax or Strict. Cookie expiry MUST NOT be the timeout mechanism. (AL-SEC-13, AL-SEC-14)
- Credentials MUST NOT travel over unencrypted transport or in URLs. (AL-SEC-16)
- Signing secrets MUST NOT have a hardcoded or default fallback. The service MUST refuse to issue credentials without one. — why: a forgeable credential defeats every logout control (AL-SEC-27, AL-SEC-28)
- On logout and timeout the client MUST remove credentials and cached authenticated data, and responses with sensitive data SHOULD forbid caching. (AL-FR-12, AL-SEC-17)
- The warning MUST give at least 20 seconds to respond where WCAG 2.2 Level A applies, and an extension MUST be confirmed by the server. (AL-FR-08, AL-FR-09)
- Every authenticated page MUST show a visible logout control. (AL-FR-14)
- All of a user's sessions MUST end when the account is disabled or deleted. (AL-FR-21)
- Timeout decisions and log timestamps MUST use synchronised server time, never the client clock. (AL-SEC-23)
- Session events (sign-in, renewal, logout, timeout, extension, invalid use) MUST be logged with no raw session ids or credentials. (AL-SEC-21)
- Session event logs MUST be kept at least 365 days, and at least 180 days within India. (AL-SEC-22, pending DP-03)
- Redirect targets after sign-in or logout MUST NOT be user-controllable. (AL-SEC-30)

## Implementation steps

1. Add `timeoutConfig` with `idleMinutes`, `absoluteHours`, `warningSeconds` per tier. Validate at start-up and reject invalid values (AL-SEC-11). Expose the effective values to the client from the server (AL-SEC-29).
2. In `credentialIssuer`, store `createdAt`, `absoluteExpiresAt` and `lastActivityAt` in `sessionStore` at sign-in. Issue credentials that expire no later than `absoluteExpiresAt` (AL-SEC-25). Fail start-up if the signing secret is missing (AL-SEC-28).
3. In `authGuard`, check both timers and the termination state against `sessionStore` using `clockSource` time on every request. Update `lastActivityAt` only for user-initiated requests (AL-FR-06). Deny and alert on store failure (AL-SEC-10).
4. Build the renewal endpoint: re-check both timers, rotate the renewal credential, and revoke the session if an old one is reused (AL-SEC-07, AL-SEC-08).
5. Build the logout endpoint: identify the session from the presented credential only, mark it terminated in `sessionStore`, and reject all its credentials (AL-SEC-04, AL-SEC-20).
6. In `clientCredentialStore`, keep credentials out of script-readable storage (HttpOnly cookie or backend-held). Provide one `clearAll()` used by logout, timeout and refusal handlers (AL-FR-12).
7. Build the client idle timer and warning. The timer only informs; the server decides. The warning is keyboard- and screen-reader-accessible, and "continue" calls the server and waits for confirmation (AL-FR-07 to AL-FR-09).
8. On any refusal from the server (timeout, revoked, expired), call `clearAll()` and show the signed-out page with a reason and no personal data (AL-FR-13).
9. Send session events to `eventLogger` with hashed session ids, and set retention to the decided period (AL-SEC-21, AL-SEC-22).
10. Add the tests from `AUTO-LOGOUT-STANDARD.md` section 11 (AL-TEST-01 to AL-TEST-35) and run them.

## Correct pattern

```typescript
// Server guard: both clocks, server time, deny on failure.
async function authGuard(req: Req): Promise<void> {
  const cred = readCredential(req);
  let s;
  try {
    s = await sessionStore.get(cred.sessionId);            // trusted lookup
  } catch {
    eventLogger.alert("session-store-unavailable");
    throw new Unauthorized("SESSION_CHECK_FAILED");        // fail closed (DP-04)
  }
  const now = clockSource.now();                           // server time only
  if (!s || s.terminated) throw new Unauthorized("SESSION_ENDED");
  if (now > s.absoluteExpiresAt) throw new Unauthorized("ABSOLUTE_EXPIRED");
  if (now - s.lastActivityAt > timeoutConfig.idleMs(s.tier))
    throw new Unauthorized("IDLE_EXPIRED");
  if (req.isUserInitiated) await sessionStore.touch(s.id, now); // not for polling
}

// Logout: identify the session from the credential only; never from a header.
async function logout(req: Req): Promise<void> {
  const cred = readCredential(req);                        // no client-supplied user id
  await sessionStore.terminate(cred.sessionId);            // all credentials die with it
  eventLogger.log("logout", hash(cred.sessionId));
}

// Client: timer informs, server decides, clear everything on any refusal.
function onServerRefusal() {
  clientCredentialStore.clearAll();
  showSignedOutPage("Your session ended. Please sign in again.");
}
```

## Bad pattern

```typescript
// BAD: client-only timer. The server never learns the session ended.
setTimeout(() => { localStorage.clear(); location.href = "/landing"; }, idleMs);

// BAD: logout trusts a client-supplied id and defaults the scope when the credential is bad.
async function logout(req: Req) {
  let scope = "DEFAULT";
  let userId = req.headers["userid"];                      // BAD: client-controlled
  try { userId = decode(req.credential).userId; scope = decode(req.credential).scope; }
  catch { /* BAD: error swallowed, wrong account may be affected */ }
  await bumpVersion(userId, scope);
}

// BAD: a check that silently passes when the store is down or the value is 0.
if (timeoutSeconds <= 0 || !store.isReady()) return true;  // BAD: control switched off

// BAD: hardcoded fallback secret.
const secret = process.env.SIGNING_SECRET || "default-secret"; // BAD

// BAD: background polling resets the idle timer.
setInterval(() => api.get("/ping", { countsAsActivity: true }), 10_000); // BAD
```

## Verify

- [ ] The server refuses a request after the idle timeout, called directly with no user interface (AL-TEST-05, AL-TEST-06).
- [ ] The server ends the session at the absolute timeout despite continuous activity (AL-TEST-18).
- [ ] A saved access credential is refused after logout and after timeout (AL-TEST-02, AL-TEST-07).
- [ ] A saved renewal credential is refused after logout and after timeout (AL-TEST-03, AL-TEST-08).
- [ ] Background polling does not reset the idle timer (AL-TEST-19).
- [ ] Back button shows no authenticated data after logout and timeout (AL-TEST-04, AL-TEST-10).
- [ ] The storage inspector shows no credential or personal data after logout (AL-TEST-17).
- [ ] Tampering with a client-held time value does not extend the session (AL-TEST-09).
- [ ] Timeout values of 0, negative, blank and text are rejected (AL-TEST-12).
- [ ] The warning is reachable by keyboard, announced, and allows at least 20 seconds (AL-TEST-21).
- [ ] "Continue" after the server ended the session is refused (AL-TEST-23).
- [ ] Logout with an expired credential and a different user id header affects no other account (AL-TEST-27).
- [ ] With the session store down, the response matches the decided rule and an alert fires (AL-TEST-26).
- [ ] The service refuses to start without the signing secret (AL-TEST-34).
- [ ] Session events are logged without raw ids, and retention is at least 365 days (AL-TEST-31, AL-TEST-32).
- [ ] Federated logout works in both directions, where federation exists (AL-TEST-13).

## Evidence for audit

- The documented timeout values per tier, with the written justification and approver (AL-CFG-01 to AL-CFG-03).
- The recorded decisions DP-01 to DP-08 from `.dpdp-kit/project-bindings.md`.
- A test run report covering AL-TEST-01 to AL-TEST-35, with network captures for the replay-after-logout and replay-after-timeout tests.
- A screenshot of the warning dialog and its keyboard and screen-reader test notes.
- Sample session event log lines showing hashed ids and no credentials.
- The log retention setting and the storage location (India) evidence.
- The server time source configuration (AL-SEC-23).
- The completed acceptance checklist from `AUTO-LOGOUT-STANDARD.md` section 12.
