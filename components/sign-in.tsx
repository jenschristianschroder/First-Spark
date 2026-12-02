'use client';

import { useState } from 'react';
import { authClient } from '@/lib/auth/client';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      if (sent) {
        const result = await authClient.signIn.emailOtp({ email: email.trim(), otp: code.trim() });
        if (result.error) throw new Error(result.error.message || 'That code could not be verified. Try again.');
        window.location.reload();
      } else {
        const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'sign-in' });
        if (result.error) throw new Error(result.error.message || 'The code could not be sent. Try again.');
        setSent(true);
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Sign-in is unavailable. Please try again.'); }
    finally { setBusy(false); }
  }

  return <form className="sign-in-form" onSubmit={submit}>
    <label htmlFor="sign-in-email">Email address</label>
    <input id="sign-in-email" type="email" autoComplete="email" required value={email} disabled={busy || sent} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/>
    {sent && <><p role="status">Check your email for a sign-in code.</p><label htmlFor="sign-in-code">Verification code</label><input id="sign-in-code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={e => setCode(e.target.value)} autoFocus/></>}
    {error && <p className="notice error" role="alert">{error}</p>}
    <button className="button primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : sent ? 'Open my world' : 'Email me a sign-in code'}</button>
    {sent && <button className="text-button" type="button" disabled={busy} onClick={() => { setSent(false); setCode(''); setError(''); }}>Use another email or request a new code</button>}
  </form>;
}

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <><button className="button small" disabled={busy} onClick={async () => {
    setBusy(true); setError('');
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error('Sign-out failed. Please try again.');
      window.location.reload();
    } catch { setError('Sign-out failed. Please try again.'); setBusy(false); }
  }}>{busy ? 'Signing out…' : 'Sign out'}</button>{error && <small role="alert">{error}</small>}</>;
}
