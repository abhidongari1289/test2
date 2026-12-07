import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { Alert, AuthCard } from '../components/AuthCard';
import { PasswordRules } from '../components/PasswordRules';
import { TextField } from '../components/TextField';

export function Signup() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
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
      const { message } = await authApi.signup(username, email, password);
      navigate('/login', { state: { notice: message } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-up failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="It only takes a minute"
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}
    >
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)}
          minLength={3} maxLength={50} required autoFocus />
        <TextField label="Email" kind="email" value={email} onChange={(e) => setEmail(e.target.value)}
          maxLength={254} required />
        <TextField label="Password" kind="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
          maxLength={72} required />
        <PasswordRules password={password} />
        <TextField label="Confirm password" kind="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} maxLength={72} required />
        <button className="btn btn-primary btn-block" disabled={busy || !username || !email || !password || !confirm}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
    </AuthCard>
  );
}
