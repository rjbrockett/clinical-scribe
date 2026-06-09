interface RedFlag {
  term: string;
  category: string;
  severity: 'critical' | 'high' | 'moderate';
}

interface Props {
  flags: RedFlag[];
  onDismiss: () => void;
}

const SEVERITY_STYLE: Record<string, { bg: string; border: string; color: string; label: string }> = {
  critical: { bg: 'rgba(248,81,73,.12)', border: 'rgba(248,81,73,.4)', color: 'var(--red)', label: '⚠ CRITICAL' },
  high:     { bg: 'rgba(210,153,34,.1)', border: 'rgba(210,153,34,.4)', color: 'var(--amber)', label: '⚑ HIGH' },
  moderate: { bg: 'rgba(88,166,255,.1)', border: 'rgba(88,166,255,.3)', color: 'var(--accent)', label: '◈ MODERATE' },
};

export default function RedFlagBanner({ flags, onDismiss }: Props) {
  if (!flags.length) return null;

  const hasCritical = flags.some(f => f.severity === 'critical');

  return (
    <div style={{
      borderBottom: '1px solid var(--border)',
      background: hasCritical ? 'rgba(248,81,73,.07)' : 'rgba(210,153,34,.05)',
      padding: '10px 20px',
      display: 'flex', alignItems: 'flex-start', gap: 12,
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: hasCritical ? 'var(--red)' : 'var(--amber)', marginBottom: 6, fontFamily: 'var(--mono)', letterSpacing: '.03em' }}>
          {hasCritical ? '⚠ CLINICAL RED FLAGS DETECTED' : '⚑ CLINICAL ALERTS DETECTED'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {flags.map((flag, i) => {
            const s = SEVERITY_STYLE[flag.severity];
            return (
              <span key={i} style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                background: s.bg, border: `1px solid ${s.border}`,
                borderRadius: 5, padding: '3px 9px', fontSize: 12,
              }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: s.color }}>{s.label}</span>
                <span style={{ color: 'var(--text)' }}>{flag.term}</span>
                <span style={{ fontSize: 10, color: 'var(--text3)' }}>{flag.category}</span>
              </span>
            );
          })}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
          Review these findings carefully before generating or finalizing the note.
        </div>
      </div>
      <button onClick={onDismiss} style={{ background: 'transparent', color: 'var(--text3)', fontSize: 16, padding: '0 4px', flexShrink: 0 }}>×</button>
    </div>
  );
}
