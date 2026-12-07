# Control 26: Store Secrets Securely (secrets in a vault, never in code)

**DPDP:** DPDP Rules 2025 r.6(1)(a) security measures and r.6(1)(b) access control — secrets management is an engineering interpretation of these.
**Type:** Infra (runtime config, CI, repo hygiene)
**Bindings:** `secretStore`, `secretLoader`, `ciSecretStore`, `secretScanner`, `keyRotation`
**Related controls:** 21 Secure SDLC, 22 SAST, 25 TLS

## Requirement

What the law asks: security measures and access control over the resources that protect personal data (r.6(1)(a),(b)).
What the control means in the app: every credential that can unlock personal data (DB passwords, JWT/encryption
keys, API keys for insurers, email/SMS, AI and scanner services) lives in a managed secret store, is injected at
runtime, is readable only by the service that needs it, is rotated, and never appears in source, CI files,
logs, frontend bundles or images.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Secret store — reuse what the platform has (AWS Secrets Manager/SSM, Azure Key Vault, GCP Secret Manager, HashiCorp Vault, Kubernetes secrets with KMS). Default: the cloud provider's native store.
- Injection model — runtime fetch by the app vs injected as env vars by the platform at deploy. Default: platform injection (no SDK code), runtime fetch only where rotation without redeploy is needed.
- Rotation periods — Default: DB and API keys 90 days; encryption keys yearly with re-wrap; immediately after any exposure.

## Rules

- No secret literal in the repository: source, config, Jenkinsfiles/workflows, Dockerfiles, docs, tests with real values. Scanner "ignore" comments do not make a committed secret acceptable. — why: git history is copied to every clone forever.
- `.env` files are gitignored and never baked into images; images get secrets at runtime.
- Frontend build variables (`VITE_*`, `NEXT_PUBLIC_*`, `REACT_APP_*`) are PUBLIC. Never put a secret there. — why: they are compiled into the JS bundle.
- Each service gets only its own secrets (least privilege on the store, per-service IAM role/policy).
- Secrets are never logged, echoed in CI output, or returned in API errors (security-rules 08).
- A secret scanner runs in CI (control 21) and blocks on any finding.
- A leaked secret is rotated FIRST, then removed from code; history rewriting alone does not fix it.
- Rotation is possible without code changes; the loader caches with a short TTL and refetches on auth failure.
- Encryption keys for PII fields come from a KMS or the secret store, with a key id/version stored next to ciphertext so keys can rotate.

## Implementation steps

1. Inventory: grep for keys/passwords/tokens in code, CI, Docker and env templates; list every secret the app uses and where it lives today.
2. Settle the decisions.
3. Move each secret to `secretStore`; wire `secretLoader` (platform injection or runtime fetch).
4. Move CI credentials to `ciSecretStore`; reference them by name.
5. Rotate every secret that was ever committed.
6. Add `secretScanner` to CI.

## Deliverable

```groovy
// Jenkins: credential from the Jenkins store, never a literal in environment {}
withCredentials([string(credentialsId: 'scanner-api-key', variable: 'API_KEY')]) { sh 'scan --key "$API_KEY"' }
```

```yaml
# secret scan step (PR gate)
- run: gitleaks detect --source . --redact --exit-code 1
```

```typescript
// runtime loader shape: cached, short TTL, no logging of values
const secret = await secrets.get(process.env.DB_SECRET_ARN!);   // ARN/name in env, value in the store
```

## Verify

- [ ] Secret scan of the full history reports no live secrets (or all found ones are rotated).
- [ ] No CI/pipeline file contains a literal credential.
- [ ] No secret in frontend env vars or the built bundle (`grep` the build output for known key prefixes).
- [ ] Each service's IAM/store policy grants only its own secrets.
- [ ] Rotation record exists for each secret with last-rotated date.

## Evidence for audit

- Secret inventory (name, store, owner, rotation period, last rotated) — like `DPDP_Key_Management.csv`.
- Secret-scan CI run.
- Store access policy export.
