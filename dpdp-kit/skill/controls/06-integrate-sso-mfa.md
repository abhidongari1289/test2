# Control 06: Integrate SSO/MFA (people sign in through one central, strong sign-in, and a password alone is never enough)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified by hand on 2026-11-27 for an earlier control and were not re-opened for this one. The Act and Rules do not name MFA or SSO; tying them to Rule 6(1)(b) is an interpretation (D16). Breach provisions are TO VERIFY.
**Type:** Feature
**Bindings:** `authenticationPolicyStore`, `loginOrchestrator`, `secondFactorService`, `factorEnrolmentService`, `recoveryService`, `identityProviderClient`, `federatedIdentityLinker`, `stepUpGuard`, `codeStore`, `attemptLimiter`, `machineAccountRegister`, `eventLogger`, `notifier`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 08 Unique IDs Only, 09 Auto Logout, 11 OAuth2 and Token-Based Protection, 12 Enable Rate Limits, 14 Track Failed Attempts, 07 Implement Role-Based Access (numbers as given for this series)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building". Many source rows are summaries or weak reads and are marked for re-check in the notes; confirm wording before an audit.

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)) and visibility of access to personal data through logs, monitoring and review (6(1)(c)), and keeping those logs for one year (6(1)(e), Rule 8(3)). A failure to take safeguards can carry a penalty of up to ₹250 crore. Rules 6 and 8 apply from about May 2027 (Rule 1(2)–(4)). CERT-In Directions of 28 April 2022 add clock synchronisation, 180-day log retention in India and 6-hour incident reporting.

What the control means in the app: Every way a person can sign in is known and goes through one set of rules. People who can reach personal data prove who they are with two different kinds of proof, and the second proof cannot be skipped by changing a request, using another route, or resetting a password. Where a company's identity provider is used, the app checks every assertion fully and checks how strongly the person signed in, instead of assuming. Recovery, factor changes and exceptions (machine and emergency accounts) are controlled and logged.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 15). The defaults are proposals, not decisions.

- **D1 Who needs MFA** (R-02, R-28, R-67, R-79, R-80). Options: all staff and administrators only / all people who can reach personal data / every account including customers. Default if the team has no preference: all staff, all administrators and every account that can reach personal data, with customers decided by risk, because OWASP says all users at minimum privileged ones and the NIST control splits privileged and non-privileged.
- **D2 Emailed or texted codes** (R-05, R-31, R-33, R-65, R-70). Options: not allowed as a factor / allowed only as a documented, temporary fallback with accepted risk / allowed as a normal factor. Default if the team has no preference: temporary documented fallback only, with an authenticator app or security key as the main factor, because NIST says email must not be used for out-of-band authentication and treats phone-network codes as restricted, and CISA calls SMS a last resort.
- **D3 Target level** (R-02, R-26, R-27, R-38). Options: ASVS L2 and NIST AAL2 / add phishing-resistant keys for administrators / L3 and AAL3 for all. Default if the team has no preference: L2 and AAL2 for everyone, and a phishing-resistant method required for administrators, because AAL2 only requires that such an option is offered while ASVS L3 requires hardware.
- **D4 SSO enforcement** (R-03, R-78). Options: SSO optional beside local passwords / SSO enforced for an organisation that turns it on, with a documented emergency account / SSO only for everyone. Default if the team has no preference: enforced for workforce users who belong to an SSO organisation, with a documented emergency account, because no source says it plainly and an open password path defeats the purpose.
- **D5 How the app learns the sign-in strength** (R-23, R-40, R-41, R-44, R-50). Options: trust the identity provider with no check / request and check the context claims and recency / always add the app's own second step after SSO. Default if the team has no preference: request and check the context claims, and where the provider cannot send them, apply the app's own second step, because NIST says the app cannot see how the person signed in unless told.
- **D6 Account linking rule** (R-20, R-45, R-92). Options: by email / by provider id plus provider's subject / by provider id plus subject with admin approval for the first link. Default if the team has no preference: provider id plus subject, with email only used to propose the link and an administrator approving it, because subject identifiers are not unique across providers and linking by email is a known bypass.
- **D7 First-time SSO users** (J7). Options: create the user automatically / only link to users created in advance. Default if the team has no preference: only link to users created in advance, because automatic creation can add accounts nobody approved.
- **D8 Recovery design** (R-08, R-09, R-74). Options: single-use recovery codes / identity-checked administrator reset / both. Default if the team has no preference: both, and a reset never signs the person in without the second factor.
- **D9 Step-up actions and recency** (R-24, R-48, R-67, R-75). Options: none / a listed set of sensitive actions with a fixed recency / every action. Default if the team has no preference: changing factors, password, email or roles and bulk export of personal data, each needing a fresh second factor within 15 minutes, because sources name the classes of action but give no list or number.
- **D10 Trusted device or remember-me** (no source). Options: none / short-lived for non-privileged accounts only / long-lived. Default if the team has no preference: none for privileged accounts and a short, revocable one for others, because no source was read on this.
- **D11 Machine and emergency accounts** (R-84, R-92). Options: allowed with a register and alerts / not allowed. Default if the team has no preference: allowed only if listed in a register, never usable through a human sign-in route, with secrets in a vault and an alert on every use, because they cannot do a second factor.
- **D12 IdP-initiated sign-in** (R-57). Options: off / on with all checks and replay detection. Default if the team has no preference: off, because it has no request binding.
- **D13 Single logout** (no source). Options: not supported / end the app session when the provider session ends for privileged users / for everyone. Default if the team has no preference: end the app session for privileged users, and document the rest.
- **D14 Failed code attempts** (R-18, R-32, R-37, R-61). Options: NIST's upper bound of 100 per authenticator / a low count per code / a low count per code plus a per-account count a new code does not reset. Default if the team has no preference: the last option with 5 or fewer per code, because a new code must not reset the count and the rate-limit control already sets the numbers.
- **D15 Secrets in addresses** (J15). Options: allow a sign-in token in the address (query string) / body or header only. Default if the team has no preference: body or header only, because addresses are logged and cached.
- **D16 Legal anchor** (R-96). Options: cite only Rule 6(1)(b), 6(1)(c) and say the MFA link is our reading / claim the Rules require MFA. Default if the team has no preference: the first, because the Rules text does not name MFA.
- **D17 Which test guide** (R-92, R-93). Options: cite the development edition of the web testing guide / write the tests from the weakness list only. Default if the team has no preference: cite the development edition as guidance and mark it non-final.
- **D18 Code lifetime for sent codes** (R-13, R-32). Options: 10 minutes / 5 minutes / other. Default if the team has no preference: 5 minutes, because the sources give 10 minutes as the ceiling and OWASP asks for short.
- **D19 Notifications** (R-04, R-06, R-74, R-75). Options: none / on factor change and recovery / also on sign-in from a new device. Default if the team has no preference: all three, because ASVS at its highest level and OWASP ask for notice after changes.

## Rules

- Every way a person can sign in MUST be listed with its factors and strength, and no undocumented way MUST exist. (R-01, R-03)
- The server MUST decide from stored policy whether a second step is required. A value sent by the client MUST NEVER switch it off, and a missing value MUST NEVER mean "no second step". (R-03, R-68, R-92)
- The second step MUST NOT be skippable by calling a later step directly, by using another route or API for the same account, or by sending a header that claims a trusted address. (R-68, R-78, R-87, R-92)
- Administrator and privileged accounts MUST use multi-factor authentication. (R-02, R-67, R-79)
- Other accounts that can reach personal data MUST use multi-factor authentication, within the scope chosen in D1. (R-67, R-80)
- Two items of the same kind (two passwords, a password and a PIN) MUST NEVER count as MFA, and neither MUST a security question. (R-26, R-69)
- A phishing-resistant method MUST be offered, and MUST be required for administrators when D3 says so. (R-27, R-28, R-64, R-66)
- A code sent by email MUST NEVER be the only second factor for an account that reaches personal data. A code sent by text message MUST only be offered with a stronger alternative available. (R-05, R-31, R-33, R-70)
- A sent one-time code MUST come from a secure random source, MUST be single-use, MUST be tied to the request that created it, and MUST expire within the lifetime chosen in D18. (R-10, R-11, R-13, R-17, R-32, R-73)
- Codes MUST NEVER be written to logs. (R-73)
- Code checks MUST be limited, and a new code MUST NOT reset the failed-attempt count. (R-18, R-32, R-37, R-61)
- An app-generated code (TOTP) MUST be checked against server time, MUST NOT be accepted twice, and its seed MUST be stored protected and MUST NEVER be shown again after enrolment. (R-15, R-59, R-60, R-71)
- When a key or passkey is used, the server MUST check the user-verification flag and MUST treat a result without it as single-factor, and MUST check the origin and relying-party identifier. (R-36, R-62, R-72)
- A forgotten-password reset and a lost-factor recovery MUST NOT sign the person in without the second factor, and recovery MUST need identity proofing equal to enrolment. (R-08, R-09, R-74)
- Changing or removing a factor MUST need fresh authentication with an existing factor, MUST NOT be allowed on the session alone, and MUST notify the person. (R-06, R-75)
- Lost or stolen factors MUST be revocable. (R-14, R-83)
- When an identity provider is used, the app MUST validate the signature, issuer, audience, validity time, request binding (nonce or request identifier) and replay for every assertion, and MUST reject anything unsigned or invalid. (R-21, R-39, R-42, R-49, R-52, R-53, R-54, R-55, R-56)
- The app MUST NEVER assume that an SSO sign-in was multi-factor. It MUST check the strength and recency the provider reports, or apply its own second step. (R-23, R-40, R-41, R-50)
- An SSO identity MUST be linked by provider identifier plus the provider's subject, never by email alone, and a provider's subject MUST NOT be treated as unique across providers. (R-20, R-45)
- Where SSO is enforced, password sign-in for those users MUST be off. (R-03, R-78)
- A sign-in token or secret MUST NEVER be carried in a URL. (D15; cite OAuth2 and token control)
- Sensitive actions MUST require step-up authentication as listed in D9. (R-24, R-48, R-67, R-75)
- Machine and emergency accounts MUST be listed in a register, MUST NEVER be usable through a human sign-in route, and every use MUST raise an alert. (R-84, R-92)
- Sign-in success and failure, second-factor use, factor changes, recovery and step-up MUST be logged with who, when and outcome, MUST NOT contain secrets or codes, and MUST be kept at least one year. (R-73, R-96, R-97, R-100)
- Clocks used to judge code and assertion lifetimes MUST be synchronised to a time source traceable to NIC or NPL. (R-99)
- Sessions after sign-in: see 09 Auto Logout and 11 OAuth2 and Token-Based Protection; an assertion's lifetime MUST NOT be used as the session limit. (R-29, R-45)
- Guessing limits and lockout: see 12 Enable Rate Limits and 14 Track Failed Attempts. Error answers MUST NOT reveal whether an account exists. (R-07)

## Implementation steps

1. Inspect the project. Report the stack, the list of sign-in routes for people, the current second-step design, the identity-provider connections, and resolve every binding name in `.dpdp-kit/project-bindings.md`. Ask D1 to D19 and record the answers.
2. Build an inventory of every sign-in path (browser, API, mobile, back-office tools, identity-provider routes, recovery routes) with who can use it and its factors. Store it in `authenticationPolicyStore` as the single source of truth.
3. Move the decision "is a second step needed" into `loginOrchestrator`, driven by stored policy and the account, never by request fields. Make "no method given" resolve to the strictest policy.
4. Implement `secondFactorService` with the factors chosen in D2 and D3, with single-use, bound, short-lived codes in `codeStore` and limits through `attemptLimiter`.
5. Implement `factorEnrolmentService` and `recoveryService` per D8, with fresh authentication and notifications through `notifier`.
6. Implement `identityProviderClient` and `federatedIdentityLinker`: full assertion validation, strength and recency checks (D5), linking (D6, D7), IdP-initiated off or guarded (D12), enforcement (D4).
7. Add `stepUpGuard` for the actions in D9 and apply it on the server for every such action.
8. Put machine and emergency accounts in `machineAccountRegister` (D11) and block them from human routes.
9. Log all events through `eventLogger` (no secrets), with the retention in the rules, and alert on emergency-account use and bursts of failures.
10. Add the tests listed under Verify to the automated suite. Do not ship if a bypass test fails.
11. Last step: write a compliance report listing each rule, its status (met, not met, not applicable, decision pending) and the file or setting that implements it.

## Correct pattern

```typescript
// The server decides; the request cannot weaken it.
async function login(req: LoginRequest): Promise<LoginResult> {
  const account = await accounts.verifyPassword(req.identifier, req.password);
  const policy = policyStore.forAccount(account);          // from stored policy only
  if (policy.secondFactorRequired) {                       // unknown/missing method => strictest policy
    const challenge = await challenges.create(account.id, { ttlSeconds: 300, singleUse: true });
    return { status: 'SECOND_FACTOR_REQUIRED', challengeId: challenge.id };  // no session yet
  }
  return sessions.start(account.id, { strength: 'single-factor' });
}

async function verifySecondFactor(challengeId: string, code: string) {
  const ch = await challenges.getActive(challengeId);                 // bound to the original login
  if (!ch || !(await limiter.allowAttempt(ch.accountId))) throw new Denied();
  if (!(await factors.verify(ch.accountId, code))) { await limiter.fail(ch.accountId); throw new Denied(); }
  await challenges.consume(ch.id);                                    // single use
  return sessions.start(ch.accountId, { strength: 'multi-factor' });  // strength recorded
}

// Federated sign-in: check everything, and check the strength reported.
function acceptAssertion(a: Assertion, expected: Expected) {
  assert(verifySignature(a, expected.idpKey));
  assert(a.issuer === expected.issuer && a.audience.includes(expected.clientId));
  assert(now() < a.notOnOrAfter && a.nonce === expected.nonce && !replayCache.seen(a.id));
  const linked = linker.find(a.issuer, a.subject);                    // issuer + subject, never email alone
  if (!meetsStrength(a, policy.minimumStrength)) return requireOwnSecondStep(linked);
  return sessions.start(linked.accountId, { strength: a.reportedStrength });
}
```

## Bad pattern

```typescript
// BAD: the client's own field decides whether the second step runs.
async function login(req) {
  const user = await verifyPassword(req.user, req.pass);
  const method = (req.loginMethod || '').toUpperCase();
  if (method && config.secondFactorEnabled(method)) return sendCode(user);  // BAD: no method => no code
  return startSession(user);                                                // password alone is enough
}

// BAD: federated login trusts the token and links by email.
function acceptToken(t) {
  const claims = decode(t);                          // BAD: no signature, audience, nonce or replay check
  const user = users.findByEmail(claims.email);      // BAD: unverified email can claim another account
  return startSession(user);                         // BAD: assumes the provider did MFA
}

// BAD: reset signs the person in without the second factor.
async function completeReset(token) { return startSession(await usersByResetToken(token)); }
```

## Verify

- [ ] Positive: with a correct password and the second factor, a session is created and records "multi-factor".
- [ ] Positive: with SSO, a valid assertion for a linked user creates a session; the strength reported by the provider is stored.
- [ ] Positive: an administrator cannot finish sign-in without a phishing-resistant method (if D3 says so).
- [ ] Negative: a correct password with the method field removed, empty or changed returns no session (second step still required).
- [ ] Negative: calling the "issue session" or later step directly, or using another route or API for the same account, does not skip the second step.
- [ ] Negative: a trusted-address or debug header does not skip the second step.
- [ ] Negative: a code works only once, fails after expiry, fails when used with another login's challenge, and a new code does not reset the failure count.
- [ ] Negative: after the allowed wrong codes the challenge or authenticator is blocked.
- [ ] Negative: password reset and recovery do not produce a session without the second factor.
- [ ] Negative: changing or removing a factor with only a session fails, and a notice is sent when it succeeds.
- [ ] Negative: an unsigned, altered, wrong-audience, expired, replayed or wrong-issuer assertion is rejected; an assertion with a changed email but the same provider subject links to the same account.
- [ ] Negative: for an SSO-enforced user, password sign-in is refused.
- [ ] Negative: an assertion that reports weak or no strength is not accepted as multi-factor.
- [ ] Negative: a machine or emergency account cannot sign in through a human route, and its use raises an alert.
- [ ] Edge: clock drift within the allowed window works and beyond it fails; IdP-initiated sign-in follows D12.
- [ ] Edge: unknown account and wrong code give the same answer and timing class.
- [ ] Edge: logs contain events but never codes, seeds, tokens or passwords.
- [ ] Edge: an inventory test fails the build when a new sign-in route is added without a policy entry.

## Evidence for audit

- The inventory of sign-in paths with factors and strength, dated and approved.
- The recorded answers to D1 to D19 in `.dpdp-kit/project-bindings.md`.
- The automated test run showing the bypass tests (missing field, direct step, alternate route, reset, recovery) passing.
- A sample of sign-in and factor-change log records (secrets removed) and the retention setting.
- The machine and emergency account register with owners and alert rules.
- Identity-provider configuration export: signature requirement, audience, enforcement flag.
- The compliance report from the last implementation step.