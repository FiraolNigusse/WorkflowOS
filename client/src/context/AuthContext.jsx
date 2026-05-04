/**
 * src/context/AuthContext.jsx — Global auth state
 *
 * Provides: user, token, login(), logout(), loading
 * Persists token and user to localStorage so sessions survive refreshes.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUser, registerUser, getMe } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true); // true while rehydrating session

  // ── Rehydrate session on mount ─────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('wf_token');
    if (!token) {
      setLoading(false);
      return;
    }
    // Verify token is still valid by hitting /api/auth/me
    getMe()
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('wf_token');
        localStorage.removeItem('wf_user');
      })
      .finally(() => setLoading(false));
  }, []);

  // ── Login ──────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    const { data } = await loginUser({ email, password });
    localStorage.setItem('wf_token', data.token);
    localStorage.setItem('wf_user',  JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  // ── Register ───────────────────────────────────────────────
  const register = useCallback(async (payload) => {
    const { data } = await registerUser(payload);
    localStorage.setItem('wf_token', data.token);
    localStorage.setItem('wf_user',  JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  // ── Logout ─────────────────────────────────────────────────
  const logout = useCallback(() => {
    localStorage.removeItem('wf_token');
    localStorage.removeItem('wf_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

// Convenience hook — throws if used outside AuthProvider
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
