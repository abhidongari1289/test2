/** Live checklist for the new-password field. UX only: the server enforces the real policy. */
export function PasswordRules({ password }: { password: string }) {
  const rules = [
    { ok: password.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Za-z]/.test(password), label: 'A letter' },
    { ok: /[0-9]/.test(password), label: 'A number' },
  ];
  return (
    <ul className="rules">
      {rules.map((r) => (
        <li key={r.label} className={r.ok ? 'ok' : ''}>
          {r.ok ? '✓' : '•'} {r.label}
        </li>
      ))}
    </ul>
  );
}
