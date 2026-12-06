import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiLogin, apiRegister, apiGetMe } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('xai_hedl_token'));
  const [user, setUser] = useState(() => {
    try {
      const storedToken = localStorage.getItem('xai_hedl_token');
      const storedUser = localStorage.getItem('xai_hedl_user');
      return storedToken && storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });
  const [loading] = useState(false);

  // Verify stored token against /api/auth/me in the background on mount
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiGetMe()
      .then((res) => {
        if (!cancelled) {
          setUser(res.data);
          localStorage.setItem('xai_hedl_user', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        // Token expired / invalid — handled by 401 interceptor
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const res = await apiLogin({ email, password });
    const authToken = res.data.token || res.data.access_token;
    const userData = res.data.user;
    setToken(authToken);
    setUser(userData);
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

