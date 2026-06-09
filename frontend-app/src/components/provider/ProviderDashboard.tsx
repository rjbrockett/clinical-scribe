import { useState, useEffect } from 'react';
import { api } from '../../api/client';
import type { Encounter, Patient, Template } from '../../types';
import NewEncounterModal from './NewEncounterModal';
import EncounterWorkspace from './EncounterWorkspace';

export default function ProviderDashboard() {
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [active, setActive] = useState<{ enc: Encounter; pat: Patient } | null>(null);
  const [filter, setFilter] = useState<'all'|'draft'|'finalized'>('all');

  function load() {
    const url = filter === 'all' ? '/encounters' : `/encounters?status=${filter}`;
    api.get<{ encounters: Encounter[] }>(url)
      .then(d => setEncounters(d.encounters))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [filter]);
  useEffect(() => {
    api.get<{ templates: Template[] }>('/templates').then(d => setTemplates(d.templates)).catch(() => {});
  }, []);

  function handleCreated(enc: Encounter, pat: Patient, resumed: boolean) {
    setShowNew(false);
    setActive({ enc, pat });
    if (!resumed) load();
  }

  async function openEncounter(enc: Encounter) {
    const d = await api.get<{ encounter: any }>(`/encounters/${enc.id}`);
    const e = d.encounter;
    setActive({ enc: e, pat: { id: e.patient_id, first_name: e.first_name, last_name: e.last_name, date_of_birth: e.date_of_birth } });
  }

  if (active) {
    return <EncounterWorkspace encounter={active.enc} patient={active.pat} onSaved={load} onClose={() => { setActive(null); load(); }} />;
  }

  const filtered = encounters;

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 2 }}>Encounter Workspace</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)' }}>Start or resume patient encounters</p>
        </div>
        <button onClick={() => setShowNew(true)}
          style={{ background: 'var(--accent)', color: 'white', padding: '9px 18px', borderRadius: 7, fontWeight: 500, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M12 5v14m-7-7h14"/></svg>
          New Encounter
        </button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {(['all','draft','finalized'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ background: 'transparent', color: filter === f ? 'var(--accent)' : 'var(--text3)', padding: '8px 14px', fontSize: 13, fontWeight: 500, borderBottom: filter === f ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 0, textTransform: 'capitalize' }}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text3)', padding: 60 }}>Loading encounters...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text3)', padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style={{ fontSize: 15, marginBottom: 6 }}>No encounters yet</div>
          <div style={{ fontSize: 13 }}>Click "New Encounter" to begin</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filtered.map(enc => (
            <button key={enc.id} onClick={() => openEncounter(enc)}
              style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 18px', textAlign: 'left', color: 'var(--text)', width: '100%', transition: 'border-color .15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border2)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
              <div style={{ width: 40, height: 40, borderRadius: 20, background: 'var(--bg3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                {(enc.first_name?.[0] || '?').toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{enc.first_name} {enc.last_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>
                  DOB: {enc.date_of_birth ? new Date(enc.date_of_birth).toLocaleDateString() : '—'} · {new Date(enc.updated_at).toLocaleString()}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                {enc.template_name && <span style={{ fontSize: 11, color: 'var(--text3)', background: 'var(--bg3)', padding: '2px 8px', borderRadius: 4 }}>{enc.template_name}</span>}
                {enc.version_count !== undefined && Number(enc.version_count) > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>v{enc.version_count}</span>
                )}
                <span style={{ fontSize: 11, padding: '2px 10px', borderRadius: 20, fontWeight: 500,
                  background: enc.status === 'finalized' ? 'var(--green-bg)' : 'var(--amber-bg)',
                  color: enc.status === 'finalized' ? 'var(--green)' : 'var(--amber)',
                  border: `1px solid ${enc.status === 'finalized' ? 'rgba(63,185,80,.3)' : 'rgba(210,153,34,.3)'}` }}>
                  {enc.status}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {showNew && <NewEncounterModal templates={templates} onCreated={handleCreated} onClose={() => setShowNew(false)} />}
    </div>
  );
}
