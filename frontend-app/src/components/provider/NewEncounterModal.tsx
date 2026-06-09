import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../../api/client';
import type { Template, Encounter, Patient } from '../../types';

interface Props {
  templates: Template[];
  onCreated: (enc: Encounter, pat: Patient, resumed: boolean) => void;
  onClose: () => void;
}

export default function NewEncounterModal({ templates, onCreated, onClose }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [templateId, setTemplateId] = useState(templates[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const d = await api.post<{ encounter: Encounter; patient: Patient; resumed: boolean }>('/encounters/start', {
        first_name: firstName, last_name: lastName, date_of_birth: dob, template_id: templateId || null,
      });
      onCreated(d.encounter, d.patient, d.resumed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to start encounter');
    } finally { setLoading(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 12, padding: 28, width: 460 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 500 }}>New Encounter</h2>
          <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 20, padding: '0 4px', lineHeight: 1 }}>×</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>First name</label>
              <input value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Jane" required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>Last name</label>
              <input value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Smith" required />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>Date of birth</label>
            <input type="date" value={dob} onChange={e => setDob(e.target.value)} required />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 }}>Note template</label>
            <select value={templateId} onChange={e => setTemplateId(e.target.value)}>
              <option value="">— Default (no template) —</option>
              {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          {error && <div style={{ background: 'var(--red-bg)', border: '1px solid rgba(248,81,73,.3)', borderRadius: 6, padding: '10px 12px', color: 'var(--red)', fontSize: 13 }}>{error}</div>}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="button" onClick={onClose} style={{ background: 'var(--bg3)', color: 'var(--text2)', padding: '8px 18px', borderRadius: 6 }}>Cancel</button>
            <button type="submit" disabled={loading} style={{ background: 'var(--accent)', color: 'white', padding: '8px 18px', borderRadius: 6, fontWeight: 500 }}>
              {loading ? 'Starting...' : 'Start Encounter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
