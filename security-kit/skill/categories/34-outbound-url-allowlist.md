# Category 34: Outbound Requests Go Only to Allowed Hosts (SSRF, CWE-918)

**Bindings:** `outboundHttpClient`

When a server calls a URL that a user (or an editable config record) can set, an attacker can point it at their own host and collect the credentials and data the server attaches, or at internal addresses (cloud metadata, admin ports).

## Rules

- Every outbound URL that comes from a request or from user-editable configuration (webhooks, integration endpoints, callback / verification URLs, image or file fetch) MUST be checked against an **allow-list of hosts** for that integration before the call. Checking the scheme alone is not enough.
- Resolve the hostname and refuse private, loopback, link-local and metadata ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16` including `169.254.169.254`, `::1`, `fc00::/7`), unless the integration is explicitly internal.
- Require `https:`. Don't follow redirects automatically, or re-check the host after each redirect.
- Validate the URL when the config is **saved** and again when it's **used**, since stored records can be changed by another path.
- Attach credentials only to requests that passed the host check. Never send integration secrets to a host taken from user input.
- Changing an integration's outbound URL or credentials is an admin action: role-checked and audit-logged (who changed it, from what, to what).
- Route all outbound calls through one shared client that applies these checks, instead of calling `axios` / `fetch` directly.
- "Test connection" and "test SSO" endpoints make outbound calls too: same host allow-list, private-range block, https-only and no-redirect rules, admin-only, and they return only a status (category 33).
- Secrets substituted into outbound headers or bodies (including template placeholders) are filled in only after the host check passes (category 33).
- Test: save a config pointing at an attacker host and at `169.254.169.254`; both are rejected, and no request is made.

## Correct pattern

```typescript
const ALLOWED_HOSTS: Record<string, string[]> = { partnerA: ["api.partner-a.com"], partnerB: ["sso.partner-b.in"] };

export async function assertAllowedUrl(integration: string, raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new BadRequestException("https only");
  if (!ALLOWED_HOSTS[integration]?.includes(url.hostname)) throw new BadRequestException("Host not allowed");
  const { address } = await dns.promises.lookup(url.hostname);
  if (isPrivateAddress(address)) throw new BadRequestException("Host not allowed");
  return url;
}

await http.post((await assertAllowedUrl("partnerA", cfg.tokenUrl)).toString(), body, { maxRedirects: 0 });
```

## Bad pattern

```typescript
await axios.post(integration.callbackUrl, body, { headers: { Authorization: basicAuth } });
// BAD: URL editable by users, credentials sent to whatever host it names
await axios.get(req.body.imageUrl); // BAD: server fetches any URL, including 169.254.169.254
```
