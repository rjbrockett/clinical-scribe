import { useState, useCallback, useRef } from 'react';
import { api } from '../../api/client';
import type { ICD10Code } from '../../types';

interface Props { onSelect: (code: ICD10Code) => void; }

export default function ICD10Search({ onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ICD10Code[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!q.trim()) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const d = await api.get<{ results: ICD10Code[] }>(`/icd10/search?q=${encodeURIComponent(q)}&limit=8`);
        setResults(d.results);
      } catch {} finally { setLoading(false); }
    }, 300);
  }, []);

  function handleInput(val: string) { setQuery(val); search(val); }


  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
      <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text2)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        ICD-10 Code Search
      </div>
      <input
        value={query}
        onChange={e => handleInput(e.target.value)}
        placeholder="Search by symptom or condition..."
        style={{ marginBottom: 10 }}
      />
      {loading && <div style={{ fontSize: 12, color: 'var(--text3)', padding: '4px 0' }}>Searching...</div>}
      {results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {results.map(r => (
            <button key={r.code} onClick={() => { onSelect(r); setQuery(''); setResults([]); }}
              style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 10px', textAlign: 'left', width: '100%', color: 'var(--text)' }}>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)', minWidth: 64, flexShrink: 0 }}>{r.code}</span>
              <span style={{ fontSize: 13, flex: 1 }}>{r.description}</span>
              {r.category && <span style={{ fontSize: 11, color: 'var(--text3)', flexShrink: 0 }}>{r.category}</span>}
            </button>
          ))}
        </div>
      )}
      {query && !loading && results.length === 0 && (
        <div style={{ fontSize: 12, color: 'var(--text3)', padding: '4px 0' }}>No codes found for "{query}"</div>
      )}
    </div>
  );
}
