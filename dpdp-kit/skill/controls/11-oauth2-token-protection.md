# Control 11: OAuth2 and Token-Based Protection (keep the keys to personal data from being stolen, forged or reused)

**DPDP:** Digital Personal Data Protection Act 2023, Section 8(5) and the Schedule (item 1). DPDP Rules 2025 (G.S.R. 846(E), 13 Nov 2025), Rule 6(1)(b), Rule 6(1)(c), Rule 6(1)(e), Rule 8(3), and commencement under Rule 1(2)–(4). These rows were verified against the official Gazette and Act PDFs for the Auto Logout control (`01-auto-logout/04-research-notes.md`) and carried into `04-research-notes.md` here as R-130 to R-133. Re-check them against the official text before sign-off. The breach-notification provisions are not cited because they have not been opened (R-134, TO VERIFY).
**Type:** Feature
**Bindings:** `authFlowClient`, `tokenIssuer`, `tokenValidator`, `keyStore`, `refreshStore`, `clientTokenStore`, `internalTokenIssuer`, `rateLimiter`, `eventLogger`, `clockSource` (names proposed here; resolve them in `.dpdp-kit/project-bindings.md`)
**Related controls:** 09 Auto Logout, 10 SQL Injection and XSS Protection, NN Access control and roles, NN Audit logging and retention, NN Secure configuration and secrets (numbers to be assigned by the kit)

Research basis: `04-research-notes.md` in this folder. The "R-" numbers after each rule point into it. The "D" numbers point into "Decide before building".

## Requirement

What the law asks: A Data Fiduciary must protect personal data in its control, including data processed for it by a Data Processor, by taking reasonable security safeguards to prevent a personal data breach (Act, Section 8(5)). Rule 6(1) sets a minimum list that includes measures to control access to the computer resources used (6(1)(b)), visibility of access to personal data through logs, monitoring and review to detect and investigate unauthorised access (6(1)(c)), and keeping those logs for one year unless another law requires more (6(1)(e)). Rule 8(3) requires logs of processing to be kept for at least one year. A breach of the Section 8(5) duty can attract a penalty of up to ₹250 crore (Schedule, item 1). The law does not mention OAuth or tokens. This control is one technical safeguard that supports the duty, and the mapping to Rule 6(1) clauses is an interpretation to confirm with legal advice.

What the control means in the app: A token is only issued after a sign-in that cannot be forged or replayed, and it is only accepted by the service it was made for, for the purpose it was made for, until it expires. Tokens are signed with keys from a managed store, never from a default value. They are never placed in a web address, never written to logs, and never left where a script on the page can read them (subject to D5). A stolen refresh token is noticed when it is reused. An auditor can see the token types, lifetimes and keys documented, the sign-in flows tested, and token events logged.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions". The sources disagree or say nothing on these points (research notes, section 12). The defaults are proposals, not decisions.

- **D1 Is the product an authorisation server?** (R-18 to R-29, R-53, R-57, R-61). Options: apply the authorisation-server rules to the product's own token issuance by analogy / apply only the refresh and issuance rules / treat it as a client and resource server only. Default if the team has no preference: apply them by analogy, because the product issues tokens that open the same data and carry the same risks.
- **D2 PKCE for confidential clients** (R-56, R-23, R-109). Options: require PKCE for every client / PKCE, or a validated `nonce` for confidential OIDC clients / `state` and `nonce` only. Default if the team has no preference: require PKCE for every client, because ASVS and OWASP say all client types and PKCE protects the code exchange itself.
- **D3 Token format** (R-99, R-91, R-93). Options: signed self-contained access tokens with a revocation mechanism / opaque reference tokens with introspection / signed short-lived access tokens with opaque refresh tokens kept on the server. Default if the team has no preference: signed short-lived access tokens with refresh tokens kept on the server, because short lifetimes avoid a lookup per request and server-held refresh state supports rotation and revocation.
- **D4 Refresh token protection** (R-22, R-61). Options: rotation with reuse detection / sender-constrained tokens (DPoP or mutual TLS) / refresh tokens held only by a backend that the browser talks to. Default if the team has no preference: rotation with reuse detection, because ASVS allows it at L1 and L2 and it needs no key support in the client.
- **D5 Where browsers keep tokens** (R-52, R-125, R-08). Options: tokens held by a backend or in HttpOnly cookies / access token in memory only / session storage with the risk accepted in writing. Default if the team has no preference: backend-held or HttpOnly cookie, because script on the page cannot read them. The sources disagree here.
- **D6 Handoff after a redirect sign-in** (R-08, R-19, R-64). Options: one-time code exchanged for tokens in a response body / a cookie set by the server / a token in the address fragment. Default if the team has no preference: a one-time code with a short life, because no token travels in a URL.
- **D7 Signing algorithm and key sharing** (R-02, R-100, R-101, R-81). Options: asymmetric signing with verifiers holding only the public key / a separate shared secret for each issuer and audience pair / one shared secret for all services. Default if the team has no preference: asymmetric signing, because OWASP says a verifier then holds only public material and cannot mint tokens.
- **D8 Boundary with Auto Logout** (R-22, R-24, R-61, R-91). Options: Auto Logout owns every timeout and logout rule, this control owns issuance, validation and refresh mechanics / this control owns refresh lifetime too / both reference one shared setting. Default if the team has no preference: Auto Logout owns the timeout numbers and logout, this control owns the mechanics, because every number should have one owner.
- **D9 Target ASVS level** (R-17, R-28, R-29). Options: L1 / L2 / L3. Default if the team has no preference: L2, because the data is sensitive personal data. Some rules (sender-constrained tokens) are L3.
- **D10 Federated assertions** (R-96, R-129). Options: follow OpenID Connect Core and the library's checks with a written list of what is verified / follow NIST SP 800-63C once read / rely on library defaults. Default if the team has no preference: the first, because the other source could not be read and library defaults were not confirmed.
- **D11 Internal and job tokens** (R-42, R-43, R-70). Options: per-call short-lived tokens with a service audience, scope and type marker / mutual TLS between services / managed service identities. Default if the team has no preference: per-call short-lived tokens, because ASVS names short-term tokens and it fits an existing pattern.
- **D12 Personal data in tokens** (R-48, R-126). Options: opaque subject identifier and role keys only / pseudonymous identifiers allowed / readable email, name or phone allowed. Default if the team has no preference: opaque subject identifier and role keys only, because anyone holding a token can read it.
- **D13 Missing signing secret at start-up** (R-118, R-44). Options: refuse to start / start but refuse to issue or accept tokens / log a warning and continue. Default if the team has no preference: refuse to start, because every fallback gives a guessable key. No source states this, so it is a judgement.
- **D14 Identity key for external providers** (R-15, R-31). Options: issuer plus subject / verified email / link once by verified email, then key on issuer plus subject. Default if the team has no preference: link once by verified email, then key on issuer plus subject, because email can change or be reassigned.
- **D15 OAuth 2.1 draft** (R-98). Options: cite only RFC 9700 / also cite the draft as informative. Default if the team has no preference: RFC 9700 only, because the draft is not a standard.
- **D16 Implicit and password grants.** Options: banned with no exception / allowed with a written exception. Default if the team has no preference: banned, because ASVS, OWASP and RFC 9700 all say not to use them.
- **D17 WSTG edition for OAuth and JWT tests** (section 6 of the notes). Options: cite WSTG Latest (dev) with a retrieval date / wait for v5.0 / write test steps from the cited specifications. Default if the team has no preference: cite Latest with a date, because the canonical v4.2 has no OAuth or JWT tests.
- **D18 SAML in scope.** Options: include the assertion checks that apply (signature, audience, time) / exclude SAML until it is researched. Default if the team has no preference: include the common checks and mark SAML-specific rules as pending research.
- **D19 Rate limits for token and sign-in endpoints** (R-92, R-113, R-119). Options: set numbers per endpoint class / one shared default. Default if the team has no preference: set numbers per endpoint class and record them, because the sources give no numbers.
- **D20 Token library upkeep.** Options: update within a set time of a security advisory / monthly review / quarterly review. Default if the team has no preference: update within a set time of an advisory, plus a monthly review, because no source gives an interval.
- **D21 Exceptions.** Options: no exceptions / a written, time-limited exception approved by the security owner and kept in a register / team lead approval. Default if the team has no preference: the written, time-limited exception, because no source covers this and an auditor will ask.
- **D22 Log retention for token events** (R-132, R-136). Options: follow the decision made for Auto Logout / 365 days / 180 days. Default if the team has no preference: the Auto Logout decision, so session and token events use one retention period. Confirm whether these events count as "logs of processing".

## Rules

**Sign-in flows (client role)**
- Sign-in with an external provider MUST use the authorization code flow. (R-21, R-59, R-109)
- The implicit grant and the password grant MUST NEVER be used. (R-21, R-59, R-109; see D16)
- Every code-flow request MUST include a PKCE challenge using S256, and `plain` MUST NEVER be used. (R-23, R-56, R-89; see D2)
- A server that issues authorisation codes MUST require PKCE and MUST reject a token request that has a verifier but no challenge. (R-23, R-57, R-90; see D1)
- A redirect callback MUST reject any response whose `state` is missing, unknown, expired, already used, or from a different browser session. (R-09, R-10, R-55, R-58)
- The `state`, `nonce` and PKCE values MUST come from a secure random generator and MUST be bound to the browser session that started the flow. (R-09, R-39, R-58)
- An OIDC client MUST validate the `nonce` in the ID token and MUST ignore every token until that check passes. (R-30, R-66, R-97)
- When a client uses more than one provider, the callback MUST check the response comes from the provider the request was sent to. (R-11, R-65)
- The ID token MUST be validated for signature, exact issuer, audience equal to the client's own identifier, and expiry before any claim is used. (R-30, R-32, R-33, R-96 TO VERIFY; see D10)
- An external identity MUST be recorded against the provider's issuer and subject identifier, and email MUST NEVER be the only key. (R-15, R-31; see D14)

**Redirects and handoff**
- Redirect addresses MUST be compared by exact string match against pre-registered values. (R-18, R-53)
- The system MUST NEVER expose an open redirector, and post-sign-in targets MUST NEVER be taken from user input. (R-54)
- Redirect and callback addresses MUST use `https`, except a local loopback address in development. (R-68)
- A token MUST NEVER be placed in a URL, including the query string. (R-49, R-64, R-85, R-87, R-114)
- After a redirect sign-in, the client MUST receive tokens through a single-use code exchanged in a response body, or through a server-held session. (R-08, R-19, R-64; see D6)
- Authorisation and redemption codes MUST be single-use, MUST expire within the configured limit, and a second use MUST revoke the tokens already issued from that code. (R-19, R-20, R-64)
- The page that handles an authorisation response MUST NEVER load third-party resources. (R-64)

**Issuing tokens**
- Every token MUST carry its issuer, audience, subject, issue time, expiry and a unique identifier. (R-80, R-82)
- Every token MUST carry a type marker that tells access, refresh, ID and internal tokens apart. (R-05, R-78, R-79, R-81)
- Tokens MUST be signed with an algorithm from an allow list, and `none` MUST NEVER be allowed. (R-02, R-72, R-103; see D7)
- Access tokens MUST have a short lifetime that is set in configuration and documented. (R-04, R-86; see D8)
- A token MUST carry only the scope and audience the receiving service needs. (R-12, R-27, R-62, R-84)
- A token MUST NEVER contain a readable email address, name, phone number or other direct personal identifier. (R-48, R-126; see D12)

**Validating tokens**
- Every service MUST verify the signature before reading any claim. (R-01, R-71)
- The accepted algorithm MUST come from the service's configuration and MUST NEVER come from the token header. (R-71, R-104)
- Verification keys MUST come only from pre-configured trusted sources, and key location headers in a token MUST NEVER be trusted. (R-03, R-105)
- Every service MUST reject a token whose issuer, audience, type, or validity period does not match. (R-04, R-05, R-06, R-75, R-76, R-80, R-83)
- A refresh token MUST NEVER be accepted as an access token, and an access token MUST NEVER be accepted as a refresh token. (R-05, R-79, R-83)
- Authorisation decisions MUST be based only on claims from a validated token. (R-14, R-83)
- A failed validation MUST return an authentication error and MUST NEVER reveal which check failed. (R-83)
- Time checks MUST use server time synchronised to an authoritative source. (R-80, R-135)

**Refresh tokens**
- A refresh token MUST have an absolute expiry. (R-24, R-61)
- A refresh token MUST be rotated on every use with the old one invalidated, or be sender-constrained. (R-22, R-61; see D4)
- Presenting a refresh token that was already used MUST revoke every refresh token of that grant. (R-22, R-124)
- A refresh token MUST be bound to the client and scope it was issued for. (R-61)
- Revoking a refresh token MUST take effect immediately. (R-91)
- Logout, password change and account disable MUST revoke the user's refresh tokens. (R-61, R-91; see D8 and Control 09)

**Keys and secrets**
- Signing keys and secrets MUST come from a secret store, and MUST NEVER be in source code or build artifacts. (R-45, R-102, R-116)
- The system MUST NEVER use a hardcoded or default fallback for a signing secret, and a service without its signing secret MUST refuse to start. (R-44, R-102, R-118; see D13)
- A shared signing secret MUST be randomly generated, at least 160 bits and at least as long as the hash output, and MUST NEVER be a password. (R-39, R-74, R-102)
- Each signing key MUST be used for one token kind and one algorithm. (R-71, R-79, R-100)
- Signing keys MUST be replaceable without a code change, on a documented rotation schedule. (R-36, R-41, R-47, R-117)
- A service that only verifies tokens MUST hold only verification material. (R-100, R-101; see D7)

**Storage and transport**
- Tokens MUST NEVER be sent over an unencrypted connection. (R-68, R-86)
- Bearer tokens MUST be sent only in the `Authorization` header, or in a POST body where a header is impossible. (R-85)
- Refresh tokens MUST NEVER be kept in browser storage that page scripts can read. (R-08, R-52, R-125; see D5)
- Access tokens MUST be held where page scripts cannot read them, unless D5 records an accepted risk. (R-52, R-125; see D5)
- Tokens MUST be removed from client storage when the session ends. (R-51)
- Client secrets MUST NEVER appear in browser or mobile app code. (R-63, R-125)
- Responses that carry tokens MUST send `Cache-Control: no-store`. (R-85, R-114)

**Internal and job tokens**
- An internal token MUST be short-lived, MUST name the service it is for, MUST carry a type marker, and MUST NEVER be accepted by a user-facing endpoint. (R-42, R-43, R-70, R-79; see D11)
- Internal endpoints MUST NEVER be reachable from outside the trusted network without token validation. (R-42, R-43)
- A front proxy MUST remove headers that carry security meaning from external requests before forwarding them. (R-69)

**Logging and endpoint protection**
- Tokens, authorisation codes and secrets MUST NEVER be written to logs, whole or inside a URL. (R-50, R-67, R-116)
- Token issue, refresh, revocation, validation failure and refresh-token reuse MUST be logged with event type, time, subject, client and outcome. (R-115, R-131)
- Sign-in, token, refresh and revocation endpoints MUST be rate limited with limits set in configuration. (R-92, R-113, R-119; see D19)
- Token event logs MUST be kept for at least one year, and at least 180 days within India. (R-132, R-136; see D22)

## Implementation steps

1. **Inspect the target project and report back before changing anything.** Report: frontend and backend frameworks, token libraries, every sign-in provider and flow in use, token format, signing algorithm and key source, where each token is stored, how refresh works, how internal calls are authenticated, and how logs treat tokens. Resolve each binding in `.dpdp-kit/project-bindings.md`. Then ask the user the "Decide before building" questions, one by one, and record the answers.
2. Build a **token inventory**: one row per token kind (access, refresh, ID, internal, reset, one-time code) with issuer, audience, lifetime, signing key, verifiers, storage, and the personal data it carries.
3. Define a **token profile** for each kind: required claims, type marker, audience, scope and lifetime, following the rules above. Keep each profile mutually exclusive from the others.
4. Build `keyStore` so every key and secret comes from the secret store, with no fallback, a start-up check for missing values (D13), and a documented rotation procedure.
5. Build `tokenIssuer` as the single place that creates tokens. Set claims, type marker, short lifetimes and the allowed algorithm there only, and keep personal data out.
6. Build `tokenValidator` as the single place that checks tokens. Make every service use it. It reads the algorithm, issuer, audience and type from configuration and checks signature, validity period and claims before any caller sees them.
7. Build `authFlowClient` for redirect flows: PKCE with S256, random bound `state` and `nonce`, exact redirect matching, issuer check for multiple providers, ID token validation, and a one-time code handoff instead of tokens in a URL.
8. Build `refreshStore` with absolute expiry, rotation with reuse detection (or the option chosen in D4), binding to client and scope, and immediate revocation hooks for logout, password change and account disable.
9. Build `clientTokenStore` to follow D5, with clearing at session end and no script-readable storage for refresh tokens.
10. Build `internalTokenIssuer` for job and service calls (D11) with a service audience, short life and type marker, and make user-facing endpoints reject them.
11. Add `rateLimiter` rules for the sign-in, token, refresh and revocation endpoints (D19), and `eventLogger` entries for token events with no token values, using the retention in D22.
12. Add static checks that fail the build on a secret fallback value, a token written to a log, a token placed in a URL, or a token verified without the central validator. Put the token libraries on the update schedule from D20.
13. Turn each line under "Verify" into an automated or manual test.
14. **Produce a compliance report:** a table with one row per rule (rule text, status of Met / Partly met / Not met / Not applicable, and the file or setting that proves it, with line numbers where code is involved), plus the recorded answers to D1 to D22 and a list of rules marked "pending decision". Do not mark a rule Met without evidence.

## Correct pattern

```typescript
// One validator for every service. Configuration decides; the token never does.
const POLICY = {
  algorithms: ["ES256"],             // allow list, no "none"
  issuer: "https://auth.example.org",
  audience: "claims-service",        // this service only
  type: "at+jwt",                    // access tokens only
  leewaySeconds: 30,
};

function validateAccessToken(raw: string, keys: KeyStore): Claims {
  const { header, payload } = parseJwt(raw);                    // no trust yet
  if (!POLICY.algorithms.includes(header.alg)) throw reject();  // header cannot choose
  if (header.typ !== POLICY.type) throw reject();               // not a refresh or ID token
  verifySignature(raw, keys.verificationKey(header.kid));       // trusted keys only
  const now = clock.nowSeconds();
  if (payload.iss !== POLICY.issuer) throw reject();
  if (!asArray(payload.aud).includes(POLICY.audience)) throw reject();
  if (payload.exp <= now - POLICY.leewaySeconds) throw reject();
  return payload;                                               // claims usable only now
}

// Redirect sign-in: random bound values, S256, one-time handoff.
const state = randomToken(32), nonce = randomToken(32), verifier = randomToken(32);
session.save({ state, nonce, verifier, provider });             // bound to this browser session
const url = buildAuthUrl({ state, nonce, code_challenge: s256(verifier),
                           code_challenge_method: "S256", redirect_uri: REGISTERED_URI });
// On return: check state matches and is unused, check issuer, check nonce, then hand the browser
// a one-time code (not a token) that it exchanges for tokens in a response body.

// Startup: a missing secret stops the service.
if (!secretStore.has("token-signing-key")) { throw new Error("signing key missing"); }
```

## Bad pattern

```typescript
// BAD: decoding is not verifying. The claims are readable by anyone.
const user = decodeJwt(token);              // BAD: signature never checked
if (user.role === "admin") grantAccess();

// BAD: the token chooses how it is checked, and there is a default secret.
verify(token, process.env.SIGNING_SECRET || "secret", { algorithms: [header.alg] }); // BAD

// BAD: any validly signed token is accepted anywhere, and refresh looks like access.
const payload = verify(token, SECRET);      // BAD: no audience, issuer or type check
const access  = sign(payload, SECRET, { expiresIn: "1h" });
const refresh = sign(payload, SECRET, { expiresIn: "30d" });   // BAD: same claims, same key

// BAD: tokens in the redirect address, and in the logs.
res.redirect(`${appUrl}/callback?accessToken=${access}&refreshToken=${refresh}`); // BAD
logger.info("redirecting", { url });        // BAD: the token is now in the log

// BAD: tokens left where any script on the page can read them.
localStorage.setItem("token", JSON.stringify({ access, refresh }));  // BAD

// BAD: a sign-in redirect with no state, and the code is trusted whoever sent it.
app.get("/callback", async (req, res) => { const t = await exchange(req.query.code); /* BAD */ });
```

## Verify

Run only in a test environment you own or have written permission to test, with test accounts and fake data. Never paste real tokens or secrets into reports.

- [ ] A token whose payload was edited but keeps the old signature is refused. (negative)
- [ ] A token whose header says `alg: none` is refused, including `None`, `NONE` and `NoNe`. (negative)
- [ ] A token signed with a different algorithm than the allow list is refused. (negative)
- [ ] A token signed with a public key used as an HMAC secret is refused. (negative)
- [ ] A token with its own key embedded in the header, or a key location header, is refused. (negative)
- [ ] A token with a `kid` that points outside the key store is refused and does not cause an error that reveals internals. (negative, edge)
- [ ] An expired token is refused, and a token just inside the leeway is accepted. (negative, edge)
- [ ] A token for a different audience or issuer is refused by every service. (negative)
- [ ] A refresh token presented as an access token is refused. (negative)
- [ ] An access token presented to the refresh endpoint is refused. (negative)
- [ ] An internal or job token presented to a user-facing endpoint is refused. (negative)
- [ ] A token signed for service A is refused by service B. (negative)
- [ ] A refresh token used twice causes the second use to fail and revokes the grant. (negative)
- [ ] A refresh token past its absolute expiry is refused. (negative, edge)
- [ ] After logout, password change and account disable, the refresh token is refused. (negative)
- [ ] A refresh exchange issues a new refresh token and the old one stops working. (positive)
- [ ] A redirect sign-in with a missing, unknown, reused or expired `state` is refused. (negative)
- [ ] A callback response copied from another browser session is refused. (negative, edge)
- [ ] A response from a different provider than the one used in the request is refused. (negative, edge)
- [ ] A token request without a PKCE verifier, or with a verifier from another code, is refused. (negative)
- [ ] A request with a challenge-less authorisation and a later verifier is refused. (negative)
- [ ] An authorisation request with `plain` as the challenge method is refused. (negative)
- [ ] An ID token with a wrong `nonce`, wrong audience or wrong issuer is refused. (negative)
- [ ] A redirect address that differs by one character from the registered one is refused. (negative, edge)
- [ ] A sign-in redirect to an address on another site is refused. (negative)
- [ ] A one-time code used twice, or used after its expiry, is refused. (negative, edge)
- [ ] After a redirect sign-in, no token appears in the address bar, browser history, server access log or referrer. (negative)
- [ ] The browser storage inspector shows no refresh token, and shows access tokens only as D5 allows. (negative)
- [ ] A client bundle search finds no client secret. (negative)
- [ ] A decoded access token contains none of: email, name, phone. (negative)
- [ ] Starting a service with the signing secret unset stops it, and no token signed with a placeholder is accepted. (negative, edge)
- [ ] Rotating a signing key lets new tokens verify and removes the old key on schedule. (positive, edge)
- [ ] Repeated failed sign-ins, refreshes and revocations from one address are throttled at the configured limit. (negative)
- [ ] Log search after a sign-in and a refresh finds no token, code or secret value. (negative)
- [ ] Token issue, refresh, revoke, validation failure and refresh reuse each appear in the log with type, time, subject, client and outcome. (positive)
- [ ] A request through an unencrypted connection to a token endpoint is refused. (negative)
- [ ] A response that carries tokens includes `Cache-Control: no-store`. (positive)
- [ ] An internal endpoint is not reachable from outside the trusted network. (negative)
- [ ] An external request carrying an internal security header is stripped by the front proxy. (negative, edge)
- [ ] A static analysis run fails on a secret fallback, a token in a URL or a log call, and a token verified outside the central validator. (negative)
- [ ] The token inventory lists every token kind found by searching the code. (edge)

## Evidence for audit

- The token inventory and token profiles, with the reviewed lifetimes, audiences and scopes.
- The recorded answers to D1 to D22 from `.dpdp-kit/project-bindings.md`, with who decided and when.
- The compliance report from the last implementation step (rule, status, file).
- Test run output for every "Verify" item, with request and response captures (secrets and tokens removed).
- The key and secret inventory, the rotation schedule, and the last rotation record from the secret store.
- A capture of the start-up check refusing to run without the signing secret.
- Browser captures after a redirect sign-in: address bar, history and storage view (no tokens).
- A sample of token event log lines (no token values), and the retention setting.
- Static analysis configuration and a failing run showing it catches the banned patterns.
- The list of rate-limit rules for sign-in, token, refresh and revocation endpoints.
- The library versions and the update record for token libraries.
- The exceptions register, if any exceptions were approved (D21).