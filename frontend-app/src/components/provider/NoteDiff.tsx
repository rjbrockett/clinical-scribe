import type { NoteVersion } from '../../types';

interface Props {
  versionA: NoteVersion;   // older
  versionB: NoteVersion;   // newer
  onClose: () => void;
}

type DiffToken = { text: string; type: 'same' | 'added' | 'removed' };

function wordDiff(oldText: string, newText: string): DiffToken[] {
  const oldWords = oldText.split(/(\s+)/);
  const newWords = newText.split(/(\s+)/);

  // Build LCS table
  const m = oldWords.length, n = newWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldWords[i - 1] === newWords[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  // Backtrack
  const tokens: DiffToken[] = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldWords[i - 1] === newWords[j - 1]) {
      tokens.unshift({ text: oldWords[i - 1], type: 'same' });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      tokens.unshift({ text: newWords[j - 1], type: 'added' });
      j--;
    } else {
      tokens.unshift({ text: oldWords[i - 1], type: 'removed' });
      i--;
    }
  }
  return tokens;
}

const SECTIONS = ['subjective', 'objective', 'assessment', 'plan'] as const;
const SECTION_LABELS: Record<string, string> = {
  subjective: 'S — Subjective',
  objective:  'O — Objective',
  assessment: 'A — Assessment',
  plan:       'P — Plan',
};

export default function NoteDiff({ versionA, versionB, onClose }: Props) {
  const hasChanges = SECTIONS.some(k => {
    const a = (versionA.content[k] as string) || '';
    const b = (versionB.content[k] as string) || '';
    return a !== b;
  });

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.78)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100,
    }}>
      <div style={{
        background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 12,
        width: 860, maxHeight: '88vh', display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}>
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>Note Diff</h2>
            <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 16 }}>
              <span>
                <span style={{ background: 'rgba(248,81,73,.15)', color: 'var(--red)', borderRadius: 3, padding: '1px 6px', fontFamily: 'var(--mono)', fontSize: 11 }}>
                  v{versionA.version_number}
                </span>
                {' '}
                {new Date(versionA.created_at).toLocaleString()} · {versionA.saved_by_name}
              </span>
              <span style={{ color: 'var(--text3)' }}>→</span>
              <span>
                <span style={{ background: 'rgba(63,185,80,.15)', color: 'var(--green)', borderRadius: 3, padding: '1px 6px', fontFamily: 'var(--mono)', fontSize: 11 }}>
                  v{versionB.version_number}
                </span>
                {' '}
                {new Date(versionB.created_at).toLocaleString()} · {versionB.saved_by_name}
              </span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 20, padding: '0 6px' }}>×</button>
        </div>

        {/* Legend */}
        <div style={{
          display: 'flex', gap: 20, padding: '8px 20px',
          borderBottom: '1px solid var(--border)', flexShrink: 0,
          fontSize: 12, color: 'var(--text3)',
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ background: 'rgba(63,185,80,.2)', color: 'var(--green)', padding: '0 6px', borderRadius: 3 }}>added</span>
            Added text
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ background: 'rgba(248,81,73,.2)', color: 'var(--red)', padding: '0 6px', borderRadius: 3, textDecoration: 'line-through' }}>removed</span>
            Removed text
          </span>
        </div>

        {/* Diff body */}
        <div style={{ overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {!hasChanges && (
            <div style={{ textAlign: 'center', color: 'var(--text3)', padding: 40, fontSize: 14 }}>
              No differences between these versions.
            </div>
          )}

          {SECTIONS.map(section => {
            const oldText = (versionA.content[section] as string) || '';
            const newText = (versionB.content[section] as string) || '';
            if (oldText === newText) return null;

            const tokens = wordDiff(oldText, newText);
            const addedCount = tokens.filter(t => t.type === 'added').length;
            const removedCount = tokens.filter(t => t.type === 'removed').length;

            return (
              <div key={section}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8,
                }}>
                  <span style={{
                    fontSize: 11, fontFamily: 'var(--mono)', fontWeight: 600,
                    color: 'var(--text3)', letterSpacing: '.05em', textTransform: 'uppercase',
                  }}>
                    {SECTION_LABELS[section]}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--green)' }}>+{addedCount}</span>
                  <span style={{ fontSize: 11, color: 'var(--red)' }}>−{removedCount}</span>
                </div>
                <div style={{
                  background: 'var(--bg2)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '12px 14px',
                  fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {tokens.map((tok, i) => {
                    if (tok.type === 'same') {
                      return <span key={i}>{tok.text}</span>;
                    }
                    if (tok.type === 'added') {
                      return (
                        <span key={i} style={{
                          background: 'rgba(63,185,80,.18)',
                          color: 'var(--green)',
                          borderRadius: 2,
                          padding: '0 1px',
                        }}>{tok.text}</span>
                      );
                    }
                    return (
                      <span key={i} style={{
                        background: 'rgba(248,81,73,.15)',
                        color: 'var(--red)',
                        textDecoration: 'line-through',
                        borderRadius: 2,
                        padding: '0 1px',
                      }}>{tok.text}</span>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* ICD-10 code changes */}
          {(() => {
            const oldCodes = new Set((versionA.content.icd10_codes || []).map(c => c.code));
            const newCodes = new Set((versionB.content.icd10_codes || []).map(c => c.code));
            const added = (versionB.content.icd10_codes || []).filter(c => !oldCodes.has(c.code));
            const removed = (versionA.content.icd10_codes || []).filter(c => !newCodes.has(c.code));
            if (!added.length && !removed.length) return null;
            return (
              <div>
                <div style={{ fontSize: 11, fontFamily: 'var(--mono)', fontWeight: 600, color: 'var(--text3)', letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 8 }}>
                  ICD-10 Changes
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {added.map(c => (
                    <div key={c.code} style={{ display: 'flex', gap: 10, background: 'rgba(63,185,80,.1)', border: '1px solid rgba(63,185,80,.2)', borderRadius: 6, padding: '6px 10px' }}>
                      <span style={{ color: 'var(--green)', fontSize: 12 }}>+</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)' }}>{c.code}</span>
                      <span style={{ fontSize: 13 }}>{c.description}</span>
                    </div>
                  ))}
                  {removed.map(c => (
                    <div key={c.code} style={{ display: 'flex', gap: 10, background: 'rgba(248,81,73,.08)', border: '1px solid rgba(248,81,73,.2)', borderRadius: 6, padding: '6px 10px' }}>
                      <span style={{ color: 'var(--red)', fontSize: 12 }}>−</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)', textDecoration: 'line-through' }}>{c.code}</span>
                      <span style={{ fontSize: 13, color: 'var(--text3)', textDecoration: 'line-through' }}>{c.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
