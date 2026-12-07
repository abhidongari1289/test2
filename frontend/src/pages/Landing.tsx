import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export function Landing() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await logout();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="landing">
      <header className="topbar">
        <Link to="/" className="brand">AuthApp</Link>
        <nav>
          {user ? (
            <>
              <span className="user-chip">{user.username}</span>
              <button className="btn btn-ghost" onClick={handleLogout} disabled={busy}>
                {busy ? 'Logging out…' : 'Log out'}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/signup" className="btn btn-primary">Sign up</Link>
            </>
          )}
        </nav>
      </header>

      <main className="hero">
        {user ? (
          <>
            <p className="eyebrow">You're signed in</p>
            <h1>Welcome, {user.username}!</h1>
            <p className="lead">Logged in as {user.email}.</p>
            <div className="hero-actions">
              <Link to="/change-password" className="btn btn-primary">Change password</Link>
              <button className="btn btn-outline" onClick={handleLogout} disabled={busy}>Log out</button>
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">Simple &amp; secure</p>
            <h1>Your account, protected.</h1>
            <p className="lead">
              Create an account in seconds, sign in securely, and reset your password any time.
            </p>
            <div className="hero-actions">
              <Link to="/signup" className="btn btn-primary">Get started</Link>
              <Link to="/login" className="btn btn-outline">I already have an account</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
