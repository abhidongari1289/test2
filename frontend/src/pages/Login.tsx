import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, AuthCard } from '../components/AuthCard';
import { TextField } from '../components/TextField';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your account"
      footer={<>Don't have an account? <Link to="/signup">Sign up</Link></>}
    >
      {notice && !error && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Email" kind="email" value={email} onChange={(e) => setEmail(e.target.value)}
          maxLength={254} required autoFocus />
        <TextField label="Password" kind="password" value={password} onChange={(e) => setPassword(e.target.value)}
          maxLength={72} required />
        <div className="row-end">
          <Link to="/forgot-password" className="small-link">Forgot password?</Link>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy || !email || !password}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthCard>
  );
}
