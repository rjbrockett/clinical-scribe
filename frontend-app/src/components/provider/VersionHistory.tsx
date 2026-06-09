import { useState, useEffect } from 'react';
import { api } from '../../api/client';
import type { NoteVersion, SOAPNote } from '../../types';
import NoteDiff from './NoteDiff';

interface Props {
  encounterId: string;
  onClose: () => void;
  onRestore: (note: SOAPNote) => void;
}

export default function VersionHistory({ encounterId, onClose, onRestore }: Props) {
  const [versions, setVersions] = useState<NoteVersion[]>([]);
  const [selected, setSelected] = useState<NoteVersion | null>(null);
  const [compareWith, setCompareWith] = useState<NoteVersion | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ versions: NoteVersion[] }>(`/encounters/${encounterId}/versions`)
      .then(d => {
        setVersions(d.versions);
        if (d.versions[0]) setSelected(d.versions[0]);
        if (d.versions[1]) setCompareWith(d.versions[1]);
      })
      .finally(() => setLoading(false));
  }, [encounterId]);

  const SECTIONS = ['subjective', 'objective', 'assessment', 'plan'] as const;

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
        <div style={{ background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 12, width: 920, maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}>

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <h2 style={{ fontSize: 15, fontWeight: 500 }}>Version History</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              {versions.length >= 2 && selected && compareWith && selected.id !== compareWith.id && (
                <button onClick={() => setShowDiff(true)}
                  style={{ background: 'var(--bg3)', color: 'var(--text2)', fontSize: 12, padding: '5px 12px', border: '1px solid var(--border)', borderRadius: 6 }}>
                  ⬡ Diff v{Math.min(selected.version_number, compareWith.version_number)} → v{Math.max(selected.version_number, compareWith.version_number)}
                </button>
              )}
              <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 20, padding: '0 6px' }}>×</button>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: 'var(--text3)' }}>Loading...</div>
          ) : (
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

              {/* Version sidebar */}
              <div style={{ width: 230, borderRight: '1px solid var(--border)', overflowY: 'auto', flexShrink: 0 }}>
                <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--text3)', borderBottom: '1px solid var(--border)' }}>
                  Click to preview · select two for diff
                </div>
                {versions.map(v => {
                  const isSelected = selected?.id === v.id;
                  const isCompare = compareWith?.id === v.id;
                  return (
                    <button key={v.id} onClick={() => {
                      if (isSelected && compareWith) return;
                      if (!selected || isCompare) { setSelected(v); return; }
                      if (isSelected) { setCompareWith(v); return; }
                      setSelected(v);
                    }}
                      style={{
                        display: 'block', width: '100%', textAlign: 'left',
                        padding: '11px 14px', background: isSelected ? 'var(--bg3)' : 'transparent',
                        borderBottom: '1px solid var(--border)', color: 'var(--text)', borderRadius: 0,
                        borderLeft: `2px solid ${isSelected ? 'var(--accent)' : isCompare ? 'var(--purple)' : 'transparent'}`,
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600, color: isSelected ? 'var(--accent)' : isCompare ? 'var(--purple)' : 'var(--text2)' }}>
                          v{v.version_number}
                        </span>
                        {isSelected && <span style={{ fontSize: 10, color: 'var(--accent)', background: 'rgba(88,166,255,.12)', padding: '0 5px', borderRadius: 3 }}>A</span>}
                        {isCompare && <span style={{ fontSize: 10, color: 'var(--purple)', background: 'rgba(188,140,255,.12)', padding: '0 5px', borderRadius: 3 }}>B</span>}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 1 }}>{new Date(v.created_at).toLocaleString()}</div>
                      <div style={{ fontSize: 11, color: 'var(--text2)' }}>{v.saved_by_name}</div>
                    </button>
                  );
                })}
              </div>

              {/* Note preview */}
              <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
                {selected && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div style={{ fontSize: 13, color: 'var(--text2)' }}>
                        Previewing <span style={{ fontFamily: 'var(--mono)', color: 'var(--accent)' }}>v{selected.version_number}</span>
                        {' '}&mdash; saved by {selected.saved_by_name}
                      </div>
                      <button onClick={() => { onRestore(selected.content); onClose(); }}
                        style={{ background: 'var(--accent)', color: 'white', padding: '6px 14px', borderRadius: 6, fontWeight: 500, fontSize: 13 }}>
                        Restore this version
                      </button>
                    </div>

                    {SECTIONS.map(k => (
                      <div key={k} style={{ marginBottom: 14 }}>
                        <div style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>{k}</div>
                        <div style={{ fontSize: 13, lineHeight: 1.75, color: 'var(--text)', background: 'var(--bg2)', borderRadius: 7, padding: '10px 13px', whiteSpace: 'pre-wrap' }}>
                          {selected.content[k] || <span style={{ color: 'var(--text3)', fontStyle: 'italic' }}>Empty</span>}
                        </div>
                      </div>
                    ))}

                    {(selected.content.icd10_codes || []).length > 0 && (
                      <div>
                        <div style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 5 }}>ICD-10 Codes</div>
                        {(selected.content.icd10_codes || []).map((c, i) => (
                          <div key={i} style={{ fontSize: 13, marginBottom: 4, display: 'flex', gap: 8 }}>
                            <span style={{ fontFamily: 'var(--mono)', color: 'var(--accent)', fontSize: 12 }}>{c.code}</span>
                            <span style={{ color: 'var(--text2)' }}>{c.description}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showDiff && selected && compareWith && (() => {
        const [older, newer] = selected.version_number < compareWith.version_number
          ? [selected, compareWith]
          : [compareWith, selected];
        return <NoteDiff versionA={older} versionB={newer} onClose={() => setShowDiff(false)} />;
      })()}
    </>
  );
}
