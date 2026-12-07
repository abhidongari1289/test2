# Category 24: Autocomplete on Credential Fields (CWE-524)

**Binding:** `safeTextInput`

## Rules

- Login identifier, OTP, and reset fields use `autocomplete="off"`; password fields use `autocomplete="new-password"` (browsers ignore `"off"` on passwords, and `new-password` keeps password managers working).
- Set these defaults once in the shared input component, not per form.
- NEVER set `autoComplete="on"` on credential fields.
