import { useState, useEffect, useRef, useCallback } from 'react';
import type { Encounter, Patient, SOAPNote, ICD10Code, StreamEvent, Template } from '../../types';
import { api, streamGenerate } from '../../api/client';
import SOAPEditor from './SOAPEditor';
import ICD10Search from './ICD10Search';
import VersionHistory from './VersionHistory';
import RedFlagBanner from './RedFlagBanner';

interface Props { encounter: Encounter; patient: Patient; onSaved: () => void; onClose: () => void; }

const EMPTY_NOTE: SOAPNote = { subjective: '', objective: '', assessment: '', plan: '', icd10_codes: [] };

export default function EncounterWorkspace({ encounter: initialEnc, patient, onSaved, onClose }: Props) {
  const [note, setNote] = useState<SOAPNote>(initialEnc.draft_json || EMPTY_NOTE);
  const [transcript, setTranscript] = useState(initialEnc.transcript || '');
  const [generating, setGenerating] = useState(false);
  const [streamSection, setStreamSection] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isReturning, setIsReturning] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showVersions, setShowVersions] = useState(false);
  const [redFlags, setRedFlags] = useState<Array<{term:string;category:string;severity:'critical'|'high'|'moderate'}>>([]);
  const [flagsDismissed, setFlagsDismissed] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState(initialEnc.template_id || '');
  const [encId] = useState(initialEnc.id);
  const [hasVersions, setHasVersions] = useState((initialEnc as any).version_count > 0);
  const stopStreamRef = useRef<(() => void) | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    api.get<{ templates: Template[] }>('/templates').then(d => setTemplates(d.templates)).catch(() => {});
  }, []);

  // Auto-save draft
  const autoSave = useCallback(() => {
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => {
      api.patch(`/encounters/${encId}/draft`, { transcript, draft_json: note, template_id: selectedTemplate || null }).catch(() => {});
    }, 1500);
  }, [encId, transcript, note, selectedTemplate]);

  useEffect(() => { autoSave(); return () => { if (autoSaveRef.current) clearTimeout(autoSaveRef.current); }; }, [autoSave]);

  // Scan for red flags as transcript is typed (debounced 800ms)
  useEffect(() => {
    if (!transcript || transcript.length < 30) { setRedFlags([]); return; }
    const t = setTimeout(() => {
      api.post<{ flags: typeof redFlags }>(`/encounters/${encId}/scan`, { transcript })
        .then(d => { setRedFlags(d.flags); setFlagsDismissed(false); })
        .catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [transcript, encId]);

  function handleGenerate() {
    if (!transcript.trim()) { setError('Please enter a transcript or clinical notes before generating.'); return; }
    setError(''); setGenerating(true); setNote(EMPTY_NOTE); setStatusMsg('Initializing...'); setIsReturning(null);

    const partialNote: SOAPNote = { ...EMPTY_NOTE };

    stopStreamRef.current = streamGenerate(encId, transcript, (ev: unknown) => {
      const event = ev as StreamEvent;
      switch (event.type) {
        case 'status': setStatusMsg(event.message || ''); break;
        case 'history_retrieved':
          setIsReturning(event.isReturningPatient || false);
          setStatusMsg(event.message || '');
          break;
        case 'start': setStatusMsg('Generating SOAP note...'); break;
        case 'chunk':
          if (event.section && event.text) {
            setStreamSection(event.section);
            const key = event.section as keyof SOAPNote;
            if (key !== 'icd10_codes') {
              partialNote[key] = ((partialNote[key] as string) || '') + event.text;
              setNote({ ...partialNote });
            }
          }
          break;
        case 'section_complete': setStreamSection(''); break;
        case 'complete':
          if (event.data) {
            setNote(event.data);
            // Auto-save the generated draft
            api.patch(`/encounters/${encId}/draft`, { transcript, draft_json: event.data, template_id: selectedTemplate || null }).catch(() => {});
          }
          setGenerating(false); setStreamSection(''); setStatusMsg('');
          break;
        case 'error':
          setError(event.message || 'Generation failed');
          setGenerating(false); setStatusMsg('');
          if (event.error === 'no_clinical_content') setNote(EMPTY_NOTE);
          break;
      }
    });
  }

  function handleStop() {
    stopStreamRef.current?.();
    setGenerating(false); setStatusMsg('');
  }

  async function handleSave() {
    setSaving(true); setError('');
    try {
      await api.post(`/encounters/${encId}/save`, { content: note });
      setSaved(true); setHasVersions(true);
      setTimeout(() => setSaved(false), 3000);
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally { setSaving(false); }
  }

  function addICD10(code: ICD10Code) {
    const codes = note.icd10_codes || [];
    if (codes.find(c => c.code === code.code)) return;
    setNote({ ...note, icd10_codes: [...codes, code] });
  }

  const patientName = `${patient.first_name} ${patient.last_name}`;
  const patientDOB = new Date(patient.date_of_birth).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg)' }}>
      {/* Workspace header */}
      <div style={{ background: 'var(--bg1)', borderBottom: '1px solid var(--border)', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
        <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 13, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 4 }}>← Back</button>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 500, fontSize: 15 }}>{patientName}</span>
            <span style={{ fontSize: 12, color: 'var(--text3)' }}>DOB: {patientDOB}</span>
            {isReturning !== null && (
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: isReturning ? 'var(--green-bg)' : 'var(--bg3)', color: isReturning ? 'var(--green)' : 'var(--text3)', border: `1px solid ${isReturning ? 'rgba(63,185,80,.3)' : 'var(--border)'}` }}>
                {isReturning ? '↩ Returning patient' : '✦ New patient'}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasVersions && (
            <button onClick={() => setShowVersions(true)}
              style={{ background: 'transparent', color: 'var(--text2)', fontSize: 12, padding: '6px 12px', border: '1px solid var(--border)', borderRadius: 6 }}>
              History
            </button>
          )}
          <select value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)}
            style={{ fontSize: 12, padding: '6px 10px', width: 'auto', color: 'var(--text2)' }}>
            <option value="">Default template</option>
            {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button onClick={handleSave} disabled={saving}
            style={{ background: saved ? 'var(--green)' : 'var(--accent)', color: 'white', padding: '6px 16px', borderRadius: 6, fontWeight: 500, fontSize: 13 }}>
            {saved ? '✓ Saved' : saving ? 'Saving...' : 'Save Note'}
          </button>
        </div>
      </div>

      {/* Status bar */}
      {(generating || statusMsg) && (
        <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse 1s infinite', flexShrink: 0 }} />
          <span style={{ color: 'var(--text2)' }}>{statusMsg}</span>
          {generating && <button onClick={handleStop} style={{ marginLeft: 'auto', background: 'transparent', color: 'var(--red)', fontSize: 12, border: '1px solid rgba(248,81,73,.3)', padding: '2px 10px', borderRadius: 4 }}>Stop</button>}
        </div>
      )}

      {error && (
        <div style={{ background: 'var(--red-bg)', borderBottom: '1px solid rgba(248,81,73,.3)', padding: '10px 20px', color: 'var(--red)', fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {error}
          <button onClick={() => setError('')} style={{ background: 'transparent', color: 'var(--red)', fontSize: 16, padding: '0 4px' }}>×</button>
        </div>
      )}

      {redFlags.length > 0 && !flagsDismissed && (
        <RedFlagBanner flags={redFlags} onDismiss={() => setFlagsDismissed(true)} />
      )}

      {/* Main workspace: 2-column layout */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
        {/* Left: Transcript */}
        <div style={{ borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', fontFamily: 'var(--mono)' }}>ENCOUNTER TRANSCRIPT</span>
            <button onClick={handleGenerate} disabled={generating}
              style={{ background: generating ? 'var(--bg3)' : 'var(--accent2)', color: generating ? 'var(--text3)' : 'white', padding: '6px 14px', borderRadius: 6, fontWeight: 500, fontSize: 13, border: `1px solid ${generating ? 'var(--border)' : 'var(--accent)'}` }}>
              {generating ? '⟳ Generating...' : '⚡ Generate Note'}
            </button>
          </div>
          <textarea
            value={transcript}
            onChange={e => setTranscript(e.target.value)}
            placeholder="Paste encounter transcript here, or type clinical observations...&#10;&#10;Example:&#10;Patient is a 58-year-old male presenting with 3-day history of productive cough, low-grade fever (38.1°C), and shortness of breath on exertion. BP 138/86, HR 88, O2 sat 95% on room air. Lungs with decreased breath sounds right base. Patient denies chest pain or hemoptysis..."
            style={{ flex: 1, resize: 'none', border: 'none', borderRadius: 0, padding: 16, lineHeight: 1.7, fontFamily: 'var(--font)', background: 'var(--bg)', fontSize: 13 }}
          />
          {/* ICD10 search at bottom of left panel */}
          <div style={{ borderTop: '1px solid var(--border)', padding: 12, flexShrink: 0 }}>
            <ICD10Search onSelect={addICD10} />
          </div>
        </div>

        {/* Right: SOAP note */}
        <div style={{ overflowY: 'auto', padding: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', fontFamily: 'var(--mono)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            SOAP NOTE
            <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 400 }}>— edit inline before saving</span>
          </div>
          <SOAPEditor
            note={note}
            streaming={generating ? { section: streamSection, active: !!streamSection } : undefined}
            onChange={setNote}
          />
        </div>
      </div>

      {showVersions && (
        <VersionHistory encounterId={encId} onClose={() => setShowVersions(false)} onRestore={n => { setNote(n); setShowVersions(false); }} />
      )}
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.3} }`}</style>
    </div>
  );
}
