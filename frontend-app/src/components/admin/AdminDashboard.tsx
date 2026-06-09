import { useState, useEffect } from 'react';
import { api } from '../../api/client';
import type { Encounter, User, Template } from '../../types';

type Tab = 'encounters' | 'providers' | 'templates';

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('encounters');
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [providers, setProviders] = useState<User[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterProvider, setFilterProvider] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  useEffect(() => {
    if (tab === 'encounters') loadEncounters();
    if (tab === 'providers') loadProviders();
    if (tab === 'templates') loadTemplates();
  }, [tab]);

  async function loadEncounters() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterProvider) params.set('provider_id', filterProvider);
    if (filterDateFrom) params.set('date_from', filterDateFrom);
    if (filterDateTo) params.set('date_to', filterDateTo);
    const d = await api.get<{ encounters: Encounter[] }>(`/admin/encounters?${params}`);
    setEncounters(d.encounters); setLoading(false);
  }

  async function loadProviders() {
    setLoading(true);
    const d = await api.get<{ providers: User[] }>('/admin/providers');
    setProviders(d.providers); setLoading(false);
  }

  async function loadTemplates() {
    setLoading(true);
    const d = await api.get<{ templates: Template[] }>('/admin/templates');
    setTemplates(d.templates); setLoading(false);
  }

  async function toggleProvider(id: string, active: boolean) {
    await api.patch(`/admin/providers/${id}/status`, { is_active: active });
    loadProviders();
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 2 }}>Admin Dashboard</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)' }}>Manage providers, encounters, and templates</p>
      </div>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
        {(['encounters','providers','templates'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ background: 'transparent', color: tab === t ? 'var(--accent)' : 'var(--text3)', padding: '8px 16px', fontSize: 13, fontWeight: 500, borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent', borderRadius: 0, textTransform: 'capitalize' }}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'encounters' && <EncountersTab encounters={encounters} providers={providers.filter(p => p.role === 'provider')} loading={loading} filterProvider={filterProvider} setFilterProvider={setFilterProvider} filterDateFrom={filterDateFrom} setFilterDateFrom={setFilterDateFrom} filterDateTo={filterDateTo} setFilterDateTo={setFilterDateTo} onFilter={loadEncounters} />}
      {tab === 'providers' && <ProvidersTab providers={providers} loading={loading} onToggle={toggleProvider} onRefresh={loadProviders} />}
      {tab === 'templates' && <TemplatesTab templates={templates} onRefresh={loadTemplates} />}
    </div>
  );
}

function EncountersTab({ encounters, providers, loading, filterProvider, setFilterProvider, filterDateFrom, setFilterDateFrom, filterDateTo, setFilterDateTo, onFilter }: any) {
  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <select value={filterProvider} onChange={e => setFilterProvider(e.target.value)} style={{ width: 200, fontSize: 13 }}>
          <option value="">All providers</option>
          {providers.map((p: User) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        <input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} style={{ width: 160, fontSize: 13 }} />
        <span style={{ color: 'var(--text3)', alignSelf: 'center', fontSize: 13 }}>to</span>
        <input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} style={{ width: 160, fontSize: 13 }} />
        <button onClick={onFilter} style={{ background: 'var(--accent)', color: 'white', padding: '8px 16px', borderRadius: 6, fontSize: 13 }}>Filter</button>
      </div>

      {loading ? <div style={{ color: 'var(--text3)', padding: 40, textAlign: 'center' }}>Loading...</div> : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Patient','Provider','Date','Template','Status','Versions'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--text3)', fontWeight: 500, fontSize: 12 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {encounters.map((enc: any) => (
              <tr key={enc.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '10px 12px' }}>{enc.first_name} {enc.last_name}</td>
                <td style={{ padding: '10px 12px', color: 'var(--text2)' }}>{enc.provider_name}</td>
                <td style={{ padding: '10px 12px', color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>{new Date(enc.encounter_date).toLocaleDateString()}</td>
                <td style={{ padding: '10px 12px', color: 'var(--text3)' }}>{enc.template_name || '—'}</td>
                <td style={{ padding: '10px 12px' }}>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: enc.status === 'finalized' ? 'var(--green-bg)' : 'var(--amber-bg)', color: enc.status === 'finalized' ? 'var(--green)' : 'var(--amber)' }}>{enc.status}</span>
                </td>
                <td style={{ padding: '10px 12px', color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 12 }}>{enc.version_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ProvidersTab({ providers, loading, onToggle, onRefresh }: any) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', specialty: '' });
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');

  async function handleAdd() {
    setAdding(true); setErr('');
    try {
      await api.post('/admin/providers', form);
      setShowAdd(false); setForm({ email: '', password: '', full_name: '', specialty: '' });
      onRefresh();
    } catch (e: any) { setErr(e.message); }
    finally { setAdding(false); }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button onClick={() => setShowAdd(!showAdd)} style={{ background: 'var(--accent)', color: 'white', padding: '8px 16px', borderRadius: 6, fontSize: 13 }}>Add Provider</button>
      </div>

      {showAdd && (
        <div style={{ background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 8, padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>New Provider Account</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Full name</label><input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></div>
            <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Specialty</label><input value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} placeholder="e.g. Internal Medicine" /></div>
            <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Password</label><input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          {err && <div style={{ color: 'var(--red)', fontSize: 12, marginBottom: 8 }}>{err}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleAdd} disabled={adding} style={{ background: 'var(--green)', color: 'white', padding: '7px 16px', borderRadius: 6, fontSize: 13 }}>{adding ? 'Adding...' : 'Create Account'}</button>
            <button onClick={() => setShowAdd(false)} style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '7px 16px', borderRadius: 6, fontSize: 13 }}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? <div style={{ color: 'var(--text3)', padding: 40, textAlign: 'center' }}>Loading...</div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {providers.map((p: User) => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 16px' }}>
              <div style={{ width: 36, height: 36, borderRadius: 18, background: p.is_active ? 'var(--accent2)' : 'var(--bg3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: 'white', flexShrink: 0 }}>
                {p.full_name[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{p.full_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>{p.email} {p.specialty ? `· ${p.specialty}` : ''}</div>
              </div>
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: p.role === 'admin' ? 'var(--amber-bg)' : 'var(--bg3)', color: p.role === 'admin' ? 'var(--amber)' : 'var(--text3)', marginRight: 4 }}>{p.role}</span>
              {p.role !== 'admin' && (
                <button onClick={() => onToggle(p.id, !p.is_active)}
                  style={{ fontSize: 12, padding: '5px 12px', borderRadius: 5, background: p.is_active ? 'var(--red-bg)' : 'var(--green-bg)', color: p.is_active ? 'var(--red)' : 'var(--green)', border: `1px solid ${p.is_active ? 'rgba(248,81,73,.3)' : 'rgba(63,185,80,.3)'}` }}>
                  {p.is_active ? 'Deactivate' : 'Activate'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TemplatesTab({ templates, onRefresh }: any) {
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState({ name: '', description: '', system_prompt: '', encounter_type: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  function startNew() {
    setEditing(null);
    setForm({ name: '', description: '', system_prompt: '', encounter_type: '' });
  }

  function startEdit(t: Template) {
    setEditing(t);
    setForm({ name: t.name, description: t.description || '', system_prompt: t.system_prompt, encounter_type: t.encounter_type || '' });
  }

  async function handleSave() {
    setSaving(true); setErr('');
    try {
      if (editing) { await api.put(`/admin/templates/${editing.id}`, form); }
      else { await api.post('/admin/templates', form); }
      setEditing(null); setForm({ name: '', description: '', system_prompt: '', encounter_type: '' });
      onRefresh();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this template?')) return;
    await api.del(`/admin/templates/${id}`);
    onRefresh();
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
      {/* List */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: 14, fontWeight: 500 }}>Templates ({templates.length})</span>
          <button onClick={startNew} style={{ background: 'var(--accent)', color: 'white', padding: '6px 14px', borderRadius: 6, fontSize: 12 }}>+ New</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {templates.map((t: Template) => (
            <div key={t.id} style={{ background: 'var(--bg1)', border: `1px solid ${editing?.id === t.id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 8, padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 500, fontSize: 13 }}>{t.name}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => startEdit(t)} style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '3px 10px', borderRadius: 4, fontSize: 12 }}>Edit</button>
                  <button onClick={() => handleDelete(t.id)} style={{ background: 'var(--red-bg)', color: 'var(--red)', padding: '3px 10px', borderRadius: 4, fontSize: 12 }}>Delete</button>
                </div>
              </div>
              {t.description && <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 4 }}>{t.description}</div>}
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Updated {new Date(t.updated_at).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div style={{ background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 8, padding: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>{editing ? `Edit: ${editing.name}` : 'New Template'}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Name *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Orthopedic Follow-Up" /></div>
          <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Description</label><input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <div><label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Encounter type</label><input value={form.encounter_type} onChange={e => setForm({ ...form, encounter_type: e.target.value })} placeholder="e.g. ortho_followup" /></div>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>System prompt *</label>
            <textarea value={form.system_prompt} onChange={e => setForm({ ...form, system_prompt: e.target.value })} rows={10} placeholder="Instructions that shape how Claude generates notes for this encounter type..." style={{ fontFamily: 'var(--mono)', fontSize: 12, lineHeight: 1.6 }} />
          </div>
          {err && <div style={{ color: 'var(--red)', fontSize: 12 }}>{err}</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleSave} disabled={saving} style={{ background: 'var(--accent)', color: 'white', padding: '8px 18px', borderRadius: 6, fontSize: 13, fontWeight: 500 }}>{saving ? 'Saving...' : editing ? 'Update Template' : 'Create Template'}</button>
            {editing && <button onClick={() => { setEditing(null); setForm({ name: '', description: '', system_prompt: '', encounter_type: '' }); }} style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '8px 14px', borderRadius: 6, fontSize: 13 }}>Cancel</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
