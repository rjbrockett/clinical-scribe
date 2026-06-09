const BASE = '/api';

function getToken() {
  return localStorage.getItem('cs_token');
}

export function setToken(t: string) { localStorage.setItem('cs_token', t); }
export function clearToken() { localStorage.removeItem('cs_token'); }

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts.headers,
    },
  });
  if (res.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Session expired');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  get: <T>(path: string) => req<T>(path),
  post: <T>(path: string, body?: unknown) => req<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) => req<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) => req<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: <T>(path: string) => req<T>(path, { method: 'DELETE' }),
};

export function streamGenerate(encounterId: string, transcript: string, onEvent: (e: unknown) => void): () => void {
  const token = getToken();
  const ctrl = new AbortController();

  fetch(`${BASE}/encounters/${encounterId}/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ transcript }),
    signal: ctrl.signal,
  }).then(async (res) => {
    if (!res.ok || !res.body) { onEvent({ type: 'error', message: 'Stream failed' }); return; }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try { onEvent(JSON.parse(line.slice(6))); } catch {}
        }
      }
    }
  }).catch((e) => { if (e.name !== 'AbortError') onEvent({ type: 'error', message: 'Connection lost' }); });

  return () => ctrl.abort();
}
