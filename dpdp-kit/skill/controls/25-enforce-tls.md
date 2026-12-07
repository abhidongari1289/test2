# Control 25: Enforce TLS 1.2+ (encryption in transit)

**DPDP:** DPDP Rules 2025 r.6(1)(a) "appropriate data security measures, such as securing of personal data through encryption"
**Type:** Infra (edge, services, database, outbound calls)
**Bindings:** `edgeTls` (CDN / load balancer / reverse proxy), `hstsSource`, `serviceTls`, `dbTls`, `outboundHttpClient`
**Related controls:** 26 Secrets, 23 Vulnerability scans (DAST checks TLS)

## Requirement

What the law asks: protect personal data with appropriate security measures such as encryption (r.6(1)(a)).
What the control means in the app: every hop that carries personal data is encrypted with TLS 1.2 or 1.3 and
valid certificates: browser → edge, edge → app, app → app, app → database, app → third-party APIs. Plain HTTP and
TLS 1.0/1.1 are refused, not just discouraged.

## Decide before building

Ask the user; do not guess. Record the answer in `.dpdp-kit/project-bindings.md` under "Decisions".
- Where TLS terminates (CDN, load balancer, ingress, app) — discover from infra first; ask only if infra is not in the repo.
- Internal hops (edge → app, service → service) — Default: TLS where traffic leaves a private network; document any plaintext hop inside a private subnet as an accepted risk.
- TLS 1.3 only vs 1.2+ — Default: 1.2+ (TLS 1.2 with modern ciphers), because some enterprise clients and insurer/TPA APIs still lack 1.3.

## Rules

- Edge minimum protocol is TLS 1.2 (e.g. CloudFront security policy `TLSv1.2_2021`, ALB policy `ELBSecurityPolicy-TLS13-1-2-2021-06`, nginx `ssl_protocols TLSv1.2 TLSv1.3;`). — why: the default policies of many CDNs/LBs still allow TLS 1.0/1.1.
- HTTP is redirected to HTTPS at the edge, and HSTS is sent: `Strict-Transport-Security: max-age=31536000; includeSubDomains`. — why: without HSTS the first request can be downgraded.
- Database connections use TLS with certificate verification (`ssl: { rejectUnauthorized: true, ca }`). — why: DB traffic carries the most PII in bulk.
- Outbound HTTPS clients NEVER disable certificate verification in production (`rejectUnauthorized: false`, `verify=False`, `InsecureSkipVerify`) (security-rules 09). For self-signed internal endpoints, pin the internal CA instead.
- Environment-based TLS bypasses (`rejectUnauthorized: isProduction`) are a finding: non-prod also carries data and the flag can be mis-set. Prefer an internal CA.
- Set a minimum TLS version on outbound Node agents (`minVersion: "TLSv1.2"`) where the runtime default allows lower.
- No mixed content: the frontend calls APIs, assets and websockets only over `https://` / `wss://`.
- Certificates are managed (ACM, cert-manager, Let's Encrypt) with automatic renewal and expiry alerts.

## Implementation steps

1. Map every hop and its TLS owner (`edgeTls`, `serviceTls`, `dbTls`, `outboundHttpClient`).
2. Read the configuration for each; where infra lives outside the repo, record "verify in cloud console" and ask the owner.
3. Set minimum protocol and redirect at the edge; add HSTS at `hstsSource`.
4. Enforce verified TLS for DB and outbound clients; remove bypasses.
5. Run the external checks under Verify.

## Deliverable

```hcl
# Terraform (shape) — CloudFront viewer certificate + redirect
viewer_certificate { minimum_protocol_version = "TLSv1.2_2021" ssl_support_method = "sni-only" acm_certificate_arn = var.cert_arn }
default_cache_behavior { viewer_protocol_policy = "redirect-to-https" }
```

```typescript
// outbound client: verify certs, minimum TLS 1.2, internal CA pinned instead of bypass
const agent = new https.Agent({ minVersion: "TLSv1.2", ca: internalCa, rejectUnauthorized: true });
```

## Verify

- [ ] `nmap --script ssl-enum-ciphers -p 443 <host>` (or SSL Labs) shows no TLS 1.0/1.1 for every public host, including API hosts.
- [ ] `curl -I http://<host>` returns a redirect to HTTPS; HTTPS responses include HSTS.
- [ ] Code search finds no `rejectUnauthorized: false`, `verify=False`, `InsecureSkipVerify: true` reachable in production.
- [ ] DB connection config has SSL on with verification in every environment.

## Evidence for audit

- TLS scan output per public host with date.
- Edge/LB TLS policy configuration (IaC or console export).
- DB TLS setting per environment.
