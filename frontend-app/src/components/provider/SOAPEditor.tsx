import type { SOAPNote, ICD10Code } from '../../types';

interface Props {
  note: SOAPNote;
  streaming?: { section: string; active: boolean };
  onChange: (note: SOAPNote) => void;
  onAddICD10?: (code: ICD10Code) => void;
}

const SECTIONS: { key: keyof SOAPNote; label: string; placeholder: string }[] = [
  { key: 'subjective', label: 'S — Subjective', placeholder: 'Chief complaint, HPI, patient-reported symptoms...' },
  { key: 'objective', label: 'O — Objective', placeholder: 'Vital signs, physical exam findings, lab results...' },
  { key: 'assessment', label: 'A — Assessment', placeholder: 'Clinical impression, diagnosis, ICD-10 codes...' },
  { key: 'plan', label: 'P — Plan', placeholder: 'Treatment plan, medications, referrals, follow-up...' },
];

export default function SOAPEditor({ note, streaming, onChange }: Props) {
  function update(key: keyof SOAPNote, val: string) {
    onChange({ ...note, [key]: val });
  }

  function removeCode(idx: number) {
    const codes = [...(note.icd10_codes || [])];
    codes.splice(idx, 1);
    onChange({ ...note, icd10_codes: codes });
  }

  const isStreaming = (key: string) => streaming?.active && streaming.section === key;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {SECTIONS.map(s => (
        <div key={s.key} style={{
          background: 'var(--bg2)', border: `1px solid ${isStreaming(s.key) ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 8, overflow: 'hidden',
          boxShadow: isStreaming(s.key) ? '0 0 0 2px rgba(88,166,255,.15)' : 'none',
          transition: 'border-color .2s, box-shadow .2s',
        }}>
          <div style={{ padding: '8px 14px', background: 'var(--bg3)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, fontFamily: 'var(--mono)', color: isStreaming(s.key) ? 'var(--accent)' : 'var(--text2)', letterSpacing: '.02em' }}>
              {s.label}
            </span>
            {isStreaming(s.key) && (
              <span style={{ fontSize: 11, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse 1s infinite' }} />
                generating
              </span>
            )}
          </div>
          <textarea
            value={(note[s.key] as string) || ''}
            onChange={e => update(s.key, e.target.value)}
            placeholder={s.placeholder}
            rows={s.key === 'assessment' || s.key === 'plan' ? 5 : 4}
            style={{ border: 'none', borderRadius: 0, resize: 'vertical', padding: '12px 14px', lineHeight: 1.7, background: 'transparent' }}
          />
        </div>
      ))}

      {/* ICD-10 codes attached to note */}
      {note.icd10_codes && note.icd10_codes.length > 0 && (
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', marginBottom: 10, fontFamily: 'var(--mono)' }}>ICD-10 Codes</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {note.icd10_codes.map((c, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg3)', borderRadius: 6, padding: '7px 10px' }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)', minWidth: 60 }}>{c.code}</span>
                <span style={{ flex: 1, fontSize: 13 }}>{c.description}</span>
                {c.confidence && (
                  <span style={{ fontSize: 11, color: c.confidence === 'high' ? 'var(--green)' : c.confidence === 'medium' ? 'var(--amber)' : 'var(--text3)' }}>
                    {c.confidence}
                  </span>
                )}
                <button onClick={() => removeCode(i)} style={{ background: 'transparent', color: 'var(--text3)', padding: '0 2px', fontSize: 16, lineHeight: 1 }}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
    </div>
  );
}
