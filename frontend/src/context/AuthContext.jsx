import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('korenta_token'));
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const savedToken = localStorage.getItem('korenta_token');
    if (!savedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/api/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('korenta_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    if (data?.requires_otp) {
      return data;
    }
    localStorage.setItem('korenta_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const adminLoginStep1 = async (email, password) => {
    const { data } = await api.post('/api/auth/admin/login', { email, password });
    return data;
  };

  const verifyAdminOtp = async (email, otp) => {
    const { data } = await api.post('/api/auth/admin/verify-otp', { email, otp });
    localStorage.setItem('korenta_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const studentLogin = async (email, mobile_number) => {
    const { data } = await api.post('/api/auth/student-login', { email, mobile_number });
    localStorage.setItem('korenta_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const applyInternship = async (payload) => {
    const { data } = await api.post('/api/auth/apply', payload);
    localStorage.setItem('korenta_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/api/auth/register', payload);
    localStorage.setItem('korenta_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('korenta_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        adminLoginStep1,
        verifyAdminOtp,
        studentLogin,
        applyInternship,
        register,
        logout,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
