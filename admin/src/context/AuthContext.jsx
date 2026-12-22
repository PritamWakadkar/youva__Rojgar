import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = localStorage.getItem('yr-admin-token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data.user?.role !== 'ADMIN') {
        localStorage.removeItem('yr-admin-token');
        setUser(null);
      } else {
        setUser(data.user);
      }
    } catch {
      localStorage.removeItem('yr-admin-token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.user?.role !== 'ADMIN') {
      throw new Error('Access denied. Administrator account required.');
    }
    localStorage.setItem('yr-admin-token', data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('yr-admin-token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated: Boolean(user), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
