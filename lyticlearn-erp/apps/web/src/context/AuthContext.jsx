import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, setAuthToken, clearAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [appConfig, setAppConfig] = useState({ version: 'production', isTrial: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const token = localStorage.getItem('lytic_token') || sessionStorage.getItem('lytic_token');
      if (!token) {
        try {
          const cfg = await api.appConfig.get();
          if (cfg && cfg.success) {
            setAppConfig({ version: cfg.version || 'production', isTrial: Boolean(cfg.isTrial) });
          }
        } catch (err) {
          // Non-fatal fallback
        }
        setLoading(false);
        return;
      }

      try {
        const res = await api.auth.me();
        if (res.appConfig) {
          setAppConfig(res.appConfig);
        } else {
          const cfg = await api.appConfig.get().catch(() => null);
          if (cfg && cfg.success) {
            setAppConfig({ version: cfg.version || 'production', isTrial: Boolean(cfg.isTrial) });
          }
        }
        if (res.success && res.user) {
          setUser(res.user);
        } else {
          clearAuthToken();
        }
      } catch (err) {
        clearAuthToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  async function login(email, password, instituteCode, remember = true) {
    const res = await api.auth.login({ email, password, instituteCode });
    if (res.appConfig) {
      setAppConfig(res.appConfig);
    }
    if (res.success && res.token) {
      setAuthToken(res.token, remember);
      setUser(res.user);
      return res.user;
    }
    throw new Error(res.message || 'Login failed');
  }

  async function logout() {
    try {
      await api.auth.logout().catch(() => {});
    } finally {
      clearAuthToken();
      setUser(null);
      window.location.href = '/login';
    }
  }

  async function refreshUser() {
    try {
      const res = await api.auth.me();
      if (res.appConfig) {
        setAppConfig(res.appConfig);
      }
      if (res.success && res.user) {
        setUser(res.user);
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  }

  function hasRole(roles) {
    if (!user || !user.role) return false;
    const userRole = user.role;
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (allowed.includes('ALL') || allowed.includes(userRole)) return true;
    if (userRole === 'HOD') {
      return (
        allowed.includes('PRINCIPAL') ||
        allowed.includes('TEACHER') ||
        allowed.includes('SCHOOL_ADMIN')
      );
    }
    return false;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        appConfig,
        isTrial: Boolean(appConfig?.isTrial),
        loading,
        isAuthenticated: !!user,
        role: user?.role,
        login,
        logout,
        refreshUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
