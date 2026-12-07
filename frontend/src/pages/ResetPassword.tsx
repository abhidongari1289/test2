import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { Alert, AuthCard } from '../components/AuthCard';
import { PasswordRules } from '../components/PasswordRules';
import { TextField } from '../components/TextField';

export function ResetPassword() {
  const navigate = useNavigate();
  const state = useLocation().state as { email?: string; notice?: string } | null;

  const [email, setEmail] = useState(state?.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const { message } = await authApi.resetPassword(email, code, password);
      navigate('/login', { replace: true, state: { notice: message } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter the 6-digit code from your email and choose a new password."
      footer={<>Didn't get a code? <Link to="/forgot-password">Send a new one</Link></>}
    >
      {state?.notice && !error && <Alert kind="success">{state.notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Email" kind="email" value={email} onChange={(e) => setEmail(e.target.value)}
          maxLength={254} required autoFocus={!email} />
        <TextField label="Reset code" kind="code" value={code} placeholder="123456"
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          maxLength={6} required autoFocus={!!email} />
        <TextField label="New password" kind="new-password" value={password}
          onChange={(e) => setPassword(e.target.value)} maxLength={72} required />
        <PasswordRules password={password} />
        <TextField label="Confirm new password" kind="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} maxLength={72} required />
        <button className="btn btn-primary btn-block"
          disabled={busy || !email || code.length !== 6 || !password || !confirm}>
          {busy ? 'Resetting…' : 'Reset password'}
        </button>
      </form>
    </AuthCard>
  );
}
