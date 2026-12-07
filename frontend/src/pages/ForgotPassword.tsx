import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { Alert, AuthCard } from '../components/AuthCard';
import { TextField } from '../components/TextField';

export function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { message } = await authApi.forgotPassword(email);
      // Email is carried in router state (memory), not localStorage.
      navigate('/reset-password', { state: { email, notice: message } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a 6-digit reset code."
      footer={<>Remembered it? <Link to="/login">Back to log in</Link></>}
    >
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Email" kind="email" value={email} onChange={(e) => setEmail(e.target.value)}
          maxLength={254} required autoFocus />
        <button className="btn btn-primary btn-block" disabled={busy || !email}>
          {busy ? 'Sending…' : 'Send reset code'}
        </button>
      </form>
      <p className="muted-note">
        Already have a code? <Link to="/reset-password">Enter it here</Link>
      </p>
    </AuthCard>
  );
}
