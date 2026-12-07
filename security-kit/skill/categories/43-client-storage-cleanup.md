# Category 43: Clear Sensitive Data from Client Storage When the Flow Ends (CWE-312, CWE-459)

**Bindings:** `sensitiveStorageCleanup`

Data written to carry state between two steps of a flow should not outlive the flow. `localStorage`
outlives the tab, the session, and often the person who used the shared machine.

## Rules

- Data written to `localStorage` / `sessionStorage` to carry state between steps of a flow (password reset, OTP verification, a multi-step wizard) must be removed as soon as the flow completes, and also when it is abandoned (the user navigates away, closes the tab mid-flow, or hits back). "Removed on success" alone misses every abandoned attempt.
- Prefer router/navigation state or an in-memory store over persistent client storage for data that only needs to survive a redirect, not a browser restart.
- If persistent storage is genuinely unavoidable (e.g. surviving a redirect to a different origin for OAuth), attach a short expiry to the value and check it on read, so a stale leftover doesn't linger indefinitely if cleanup is ever missed.
- Treat any identifier that can be combined with other leaked data to re-identify a person (email, userId, phone) as sensitive for this purpose, even when it isn't a password or token by itself.

## Correct pattern

```typescript
useEffect(() => {
  return () => localStorage.removeItem("pendingPasswordReset"); // cleared on unmount too, not only on success
}, []);

onResetComplete(() => localStorage.removeItem("pendingPasswordReset"));
```

## Bad pattern

```typescript
// BAD: written once, never removed on success or on abandonment
localStorage.setItem("pendingPasswordReset", JSON.stringify({ emailId, userId }));
```
