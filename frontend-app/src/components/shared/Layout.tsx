import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface Props { children: ReactNode; }

export default function Layout({ children }: Props) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();

  function handleLogout() { logout(); nav('/login'); }

  const isAdmin = user?.role === 'admin';

  const navLinks = isAdmin
    ? [{ to: '/admin', label: 'Dashboard' }, { to: '/admin/providers', label: 'Providers' }, { to: '/admin/templates', label: 'Templates' }]
    : [{ to: '/', label: 'Workspace' }, { to: '/encounters', label: 'Encounters' }];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top nav */}
      <header style={{ background: 'var(--bg1)', borderBottom: '1px solid var(--border)', padding: '0 24px', display: 'flex', alignItems: 'center', gap: 24, height: 52, flexShrink: 0 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)', textDecoration: 'none' }}>
          <div style={{ width: 28, height: 28, background: 'var(--accent)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </div>
          <span style={{ fontFamily: 'var(--mono)', fontWeight: 500, fontSize: 14 }}>ClinicalScribe</span>
        </Link>

        <nav style={{ display: 'flex', gap: 4, flex: 1 }}>
          {navLinks.map(l => (
            <Link key={l.to} to={l.to} style={{
              padding: '4px 12px', borderRadius: 6, fontSize: 13, fontWeight: 500,
              color: loc.pathname === l.to || (l.to !== '/' && loc.pathname.startsWith(l.to)) ? 'var(--text)' : 'var(--text2)',
              background: loc.pathname === l.to || (l.to !== '/' && loc.pathname.startsWith(l.to)) ? 'var(--bg3)' : 'transparent',
              textDecoration: 'none',
            }}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isAdmin && <span style={{ fontSize: 11, padding: '2px 8px', background: 'var(--amber-bg)', color: 'var(--amber)', borderRadius: 20, border: '1px solid rgba(210,153,34,.3)', fontFamily: 'var(--mono)' }}>ADMIN</span>}
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>{user?.full_name}</div>
          {user?.specialty && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{user.specialty}</div>}
          <button onClick={handleLogout} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 12, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 4 }}>
            Sign out
          </button>
        </div>
      </header>

      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>
    </div>
  );
}
