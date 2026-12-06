import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiLogin, apiRegister, apiGetMe } from '../services/api';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const storedToken = localStorage.getItem('xai_hedl_token');
    const storedUser = localStorage.getItem('xai_hedl_user');
    return storedToken && storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('xai_hedl_token'));
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('xai_hedl_token')));

  // Restore / validate stored session on mount so route guards wait when a token exists
  // (including when cached xai_hedl_user is absent or corrupt).
  useEffect(() => {
    const initialToken = localStorage.getItem('xai_hedl_token');
    if (!initialToken) return;

    let cancelled = false;
    apiGetMe()
      .then((res) => {
        if (!cancelled) {
          setUser(res.data);
          localStorage.setItem('xai_hedl_user', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        // 401 token cleanup & redirect are handled in api.js when tokens match
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await apiLogin({ email, password });
    const authToken = res.data.token || res.data.access_token;
    const userData = res.data.user;
    setToken(authToken);
    setUser(userData);
    setLoading(false);
    localStorage.setItem('xai_hedl_token', authToken);
    localStorage.setItem('xai_hedl_user', JSON.stringify(userData));
    return userData;
  }, []);

  const register = useCallback(async (data) => {
    const res = await apiRegister(data);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setLoading(false);
    localStorage.removeItem('xai_hedl_token');
    localStorage.removeItem('xai_hedl_user');
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export default AuthContext;
