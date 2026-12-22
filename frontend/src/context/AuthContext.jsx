import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearAccessToken, getAccessToken, setAccessToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      if (!getAccessToken()) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await apiRequest('/auth/me');
        if (active) setUser(data.user);
      } catch {
        clearAccessToken();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    restoreSession();
    const onStorage = (event) => {
      if (event.key && event.key !== 'mecanicapro_access_token_v3') return;
      if (!getAccessToken()) setUser(null);
      else apiRequest('/auth/me').then((data) => setUser(data.user)).catch(() => { clearAccessToken(); setUser(null); });
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  async function login(email, password) {
    const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setAccessToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register({ nombre, email, password, telefono = '' }) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nombre, email, password, telefono }),
    });
    setAccessToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function updateProfile(profile) {
    const data = await apiRequest('/auth/me', { method: 'PUT', body: JSON.stringify(profile) });
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearAccessToken();
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, login, register, updateProfile, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return context;
}
