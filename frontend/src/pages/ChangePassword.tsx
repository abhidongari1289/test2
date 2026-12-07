import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, authApi } from '../api';
import { useAuth } from '../AuthContext';
import { Alert, AuthCard } from '../components/AuthCard';
import { PasswordRules } from '../components/PasswordRules';
import { TextField } from '../components/TextField';

/** In-app password change for a logged-in user (no email needed: the current password is the proof). */
export function ChangePassword() {
  const { setUser } = useAuth();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirm) {
      setError('New passwords do not match');
      return;
    }
    setBusy(true);
    try {
      const { message, user } = await authApi.changePassword(current, password);
      setUser(user);
      setSuccess(message);
      setCurrent('');
      setPassword('');
      setConfirm('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setUser(null); // session ended elsewhere
      setError(err instanceof ApiError ? err.message : 'Could not change password');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Change password"
      subtitle="Enter your current password, then choose a new one."
      footer={<Link to="/">← Back to home</Link>}
    >
      {success && <Alert kind="success">{success}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Current password" kind="password" value={current}
          onChange={(e) => setCurrent(e.target.value)} maxLength={72} required autoFocus />
        <TextField label="New password" kind="new-password" value={password}
          onChange={(e) => setPassword(e.target.value)} maxLength={72} required />
        <PasswordRules password={password} />
        <TextField label="Confirm new password" kind="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} maxLength={72} required />
        <button className="btn btn-primary btn-block" disabled={busy || !current || !password || !confirm}>
          {busy ? 'Saving…' : 'Update password'}
        </button>
      </form>
      <p className="muted-note">
        Don't remember your current password? Log out and use <strong>Forgot password</strong> on the login page.
      </p>
    </AuthCard>
  );
}
