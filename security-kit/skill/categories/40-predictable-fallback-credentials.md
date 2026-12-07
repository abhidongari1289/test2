# Category 40: Predictable or Hardcoded Fallback Credentials (CWE-798, CWE-330, CWE-521)

**Bindings:** `generatedCredentialSource`

A password, PIN, or access code is only as strong as its least random generation path. A clever primary
scheme is worthless if a predictable or hardcoded value is substituted the moment something fails.

## Rules

- NEVER derive a password, PIN, or access code from fields an attacker can already know or guess (first name, date of birth, employee ID, last 4 of a phone number). Anyone with partial PII on a target can compute the rest.
- NEVER hardcode a fallback credential ("Welcome@1234", "Password123") to display or set when a real value can't be fetched or generated. A literal fallback becomes a universal key the moment two environments, or two failed requests, both hit it.
- When credential generation or retrieval fails, surface an error and stop. Do not silently substitute a default that looks legitimate to the end user: they will trust and reuse it.
- Any app-generated password or PIN meant to protect a document or resource must come from a cryptographically random generator (`crypto.randomBytes` / `crypto.randomInt`), be long and random enough to resist offline guessing, and must never be logged (see category 34) or embedded as a literal default in server config.
- Hold the server-side default to the same bar as the client-visible one: a `DEFAULT_PASSWORD = "Welcome@123"` constant in backend config is exploitable the same way the modal that displays it is. Check both ends for the same literal.

## Correct pattern

```typescript
function buildFilePassword(): string {
  return crypto.randomBytes(9).toString("base64url"); // random, not derived from user attributes
}

// On failure, fail the request; do not substitute a default
if (!config) throw new ServiceUnavailableException("Password configuration unavailable");
```

## Bad pattern

```typescript
// BAD: guessable from fields an attacker can already know
const filePassword = `${firstName}@${dob.getFullYear()}`;

// BAD: hardcoded fallback shown to the user as if it were real
const password = config?.generatedPassword ?? "Welcome@1234";

// BAD: matching hardcoded default on the server
const DEFAULT_FILE_PASSWORD = "Welcome@123";
```
