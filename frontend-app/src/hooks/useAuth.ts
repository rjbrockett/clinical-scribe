import { useState, useEffect, createContext, useContext } from 'react';
import type { User } from '../types';
import { api, setToken, clearToken } from '../api/client';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthCtx>({
  user: null, loading: true,
  login: async () => {}, logout: () => {},
});

export function useAuth() { return useContext(AuthContext); }

export function useAuthProvider() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('cs_token');
    if (!token) { setLoading(false); return; }
    api.get<{ user: User }>('/auth/me')
      .then(d => setUser(d.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const d = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    setToken(d.token);
    setUser(d.user);
  }

  function logout() {
    api.post('/auth/logout').catch(() => {});
    clearToken();
    setUser(null);
  }

  return { user, loading, login, logout };
}
