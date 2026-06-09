import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(email, password);
      nav('/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ width: 380 }}>
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{ width: 36, height: 36, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </div>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 18, fontWeight: 500, letterSpacing: '-0.02em' }}>ClinicalScribe</span>
          </div>
          <p style={{ color: 'var(--text3)', fontSize: 13 }}>AI-powered clinical documentation platform</p>
        </div>

        {/* Card */}
        <div style={{ background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 10, padding: 32 }}>
          <h1 style={{ fontSize: 16, fontWeight: 500, marginBottom: 24, color: 'var(--text)' }}>Sign in to your account</h1>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>Email address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@clinic.com" required autoFocus />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>

            {error && (
              <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(248,81,73,.3)', borderRadius: 6, padding: '10px 12px', color: 'var(--red)', fontSize: 13 }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              background: loading ? 'var(--bg3)' : 'var(--accent)', color: loading ? 'var(--text3)' : 'white',
              padding: '10px 0', borderRadius: 6, fontWeight: 500, marginTop: 4, width: '100%'
            }}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>

        {/* Demo credentials */}
        <div style={{ marginTop: 20, padding: 16, background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 8 }}>
          <p style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 10, fontFamily: 'var(--mono)' }}>// Demo credentials</p>
          {[
            { label: 'Admin', email: 'admin@clinicscribe.com', pw: 'Admin@123' },
            { label: 'Dr. Chen (Provider)', email: 'dr.chen@clinicscribe.com', pw: 'Provider@123' },
            { label: 'Dr. Patel (Provider)', email: 'dr.patel@clinicscribe.com', pw: 'Provider@123' },
          ].map(c => (
            <button key={c.email} onClick={() => { setEmail(c.email); setPassword(c.pw); }}
              style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', color: 'var(--text2)', padding: '4px 0', fontSize: 12, borderRadius: 0 }}>
              <span style={{ color: 'var(--accent)', fontFamily: 'var(--mono)' }}>{c.label}</span> — {c.email}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
