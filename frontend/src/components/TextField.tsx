import { InputHTMLAttributes, useId, useState } from 'react';

type Kind = 'text' | 'email' | 'password' | 'new-password' | 'code';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'autoComplete'> {
  label: string;
  kind?: Kind;
  hint?: string;
}

/**
 * Shared input (security rule 24, binding `safeTextInput`): safe autocomplete defaults are set
 * here once. Identifier/code fields use "off"; password fields use "current-password" (login)
 * or "new-password" so browsers and password managers behave correctly.
 */
const AUTOCOMPLETE: Record<Kind, string> = {
  text: 'off',
  email: 'off',
  code: 'one-time-code',
  password: 'current-password',
  'new-password': 'new-password',
};

export function TextField({ label, kind = 'text', hint, ...rest }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = kind === 'password' || kind === 'new-password';
  const type = isPassword ? (visible ? 'text' : 'password') : kind === 'email' ? 'email' : 'text';

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          type={type}
          autoComplete={AUTOCOMPLETE[kind]}
          inputMode={kind === 'code' ? 'numeric' : undefined}
          spellCheck={false}
          autoCapitalize="off"
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="toggle"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
