# Category 33: No Secrets, Debug Data or DB Errors in API Responses (CWE-200, CWE-209, CWE-532)

**Bindings:** `errorFilter`, `secretMasking`

What a response carries is as much a security decision as who may call it. Debug captures, raw error messages and unmasked config fields hand an attacker credentials and schema details.

## Rules

- NEVER put outbound request details in a response: headers (Basic auth, Bearer tokens, API keys), request bodies, resolved env or secret-manager values. "Debug capture" objects stay in server logs, redacted, and are never serialised to the client, on success or on error.
- Read endpoints for configuration (integrations, credentials, webhooks) return secrets **masked** (`"****"` or last 4 characters) or omitted. Never return a stored password, client secret or key, even to admins. Editing replaces the value without reading it back.
- NEVER return raw database or library error messages (`error.message`, `error.detail`, stack traces) in an HTTP response. Use a global exception filter: log the full error with a trace id, and return a generic message plus that trace id.
- Validation errors may say which **field** is wrong, but never echo SQL, file paths or internal hostnames.
- Logs are a response too: redact tokens, passwords and secrets before logging (no `console.log(headers)`). Full logging rules: category 42.
- When a feature needs to show diagnostics (a "test connection" screen), return only status codes, timings and a redacted summary, behind an admin role check.
- Template placeholders that resolve server values (`{{env:X}}`, `${process.env.X}`) in user-editable configs are a secret-exfiltration path. Don't resolve env vars from stored templates. If a template must reference a secret, use an allow-list of named secrets per integration, sent only to that integration's allowed hosts (category 34).
- Public (unauthenticated) endpoints get their **own minimal response DTO**: only what the screen shows (e.g. name and city). Never reuse an internal or admin response object on a public route; it carries internal ids, owner names and emails, and status fields. Require a verified step (OTP) before returning anything account-specific, and rate-limit the endpoint.
- Client mistakes return 4xx, not 500. The global exception handler maps framework errors first (missing parameter or bad body → 400, wrong method → 405, unsupported content type → 415, oversized body → 413) and returns 500 only for real server faults. Add tests for these codes.
- Test: trigger an error and a debug path, and check the body for `Authorization`, `password`, `secret`, `token` and SQL keywords.

## Correct pattern

```typescript
@Catch()
export class SafeErrorFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    const traceId = randomUUID();
    logger.error({ traceId, err: redact(err) });                    // full detail stays server-side
    const status = err instanceof HttpException ? err.getStatus() : 500;
    host.switchToHttp().getResponse().status(status).json({ message: "Request failed", traceId });
  }
}

const view = { ...config, password: config.password ? "****" : null, clientSecret: undefined }; // masked
```

## Bad pattern

```typescript
return { data, debugCapture: { url, headers, body } }; // BAD: outbound credentials in the response
return res.status(500).json({ message: error.message }); // BAD: DB error text returned (enables extraction)
return this.repo.findOne({ where: { id } });             // BAD: stored username/password returned as-is
```
