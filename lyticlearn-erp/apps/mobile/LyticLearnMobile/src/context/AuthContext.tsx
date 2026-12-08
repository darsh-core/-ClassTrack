import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { mobileApi, setToken as setApiToken } from '../services/mobileApi';
import { getBaseUrl, setBaseUrl } from '../config/apiConfig';

const SESSION_TOKEN_KEY = '@lytic_session_token';
const SESSION_USER_KEY = '@lytic_session_user';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: string;
  roleName?: string;
  institute?: {
    id: string;
    code: string;
    name: string;
  };
  teacher?: {
    id: string;
    employee_number: string;
    department: string;
    isClassTutor?: boolean;
    tutoredSection?: any;
    tutoredSectionId?: string;
  };
  isClassTutor?: boolean;
  student?: {
    id?: string;
    admissionNumber?: string;
    rollNumber?: string;
    className?: string;
    sectionName?: string;
    classId?: string;
    sectionId?: string;
  };
  parent?: any;
  children?: any[];
}

interface AppConfig {
  version: string;
  isTrial: boolean;
  notifyEnabled: boolean;
  fallbackSmsNumber: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  appConfig: AppConfig;
  isTrial: boolean;
  notifyEnabled: boolean;
  fallbackSmsNumber: string;
  loading: boolean;
  apiUrl: string;
  login: (email: string, password: string, instituteCode?: string) => Promise<void>;
  logout: () => void;
  updateApiUrl: (url: string) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [appConfig, setAppConfig] = useState<AppConfig>({
    version: 'production',
    isTrial: false,
    notifyEnabled: false,
    fallbackSmsNumber: '9442211279',
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [apiUrl, setApiUrlState] = useState<string>(getBaseUrl());

  useEffect(() => {
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(SESSION_TOKEN_KEY),
          AsyncStorage.getItem(SESSION_USER_KEY),
        ]);
        if (savedToken && savedUser) {
          setToken(savedToken);
          setApiToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch {
        // Ignore storage read errors
      }
    })();
  }, []);

  useEffect(() => {
    setApiToken(token);
  }, [token]);

  useEffect(() => {
    mobileApi.appConfig
      .get()
      .then((cfg) => {
        if (cfg && cfg.success) {
          setAppConfig({
            version: cfg.version || 'production',
            isTrial: Boolean(cfg.isTrial),
            notifyEnabled: Boolean(cfg.notifyEnabled),
            fallbackSmsNumber: cfg.fallbackSmsNumber || '9442211279',
          });
        }
      })
      .catch(() => {});
  }, [apiUrl]);

  const login = async (email: string, password: string, instituteCode?: string) => {
    setLoading(true);
    try {
      const res = await mobileApi.auth.login({ email, password, instituteCode });
      if (res.appConfig) {
        setAppConfig({
          version: res.appConfig.version || 'production',
          isTrial: Boolean(res.appConfig.isTrial),
          notifyEnabled: Boolean(res.appConfig.notifyEnabled),
          fallbackSmsNumber: res.appConfig.fallbackSmsNumber || '9442211279',
        });
      }
      if (res.success && res.token) {
        setToken(res.token);
        setApiToken(res.token);
        setUser(res.user);
        AsyncStorage.setItem(SESSION_TOKEN_KEY, res.token).catch(() => {});
        AsyncStorage.setItem(SESSION_USER_KEY, JSON.stringify(res.user)).catch(() => {});
      } else {
        throw new Error(res.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setApiToken(null);
    setUser(null);
    Promise.all([
      AsyncStorage.removeItem(SESSION_TOKEN_KEY),
      AsyncStorage.removeItem(SESSION_USER_KEY),
    ]).catch(() => {});
  };

  const updateApiUrl = (url: string) => {
    setBaseUrl(url);
    setApiUrlState(getBaseUrl());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        appConfig,
        isTrial: Boolean(appConfig?.isTrial),
        notifyEnabled: Boolean(appConfig?.notifyEnabled),
        fallbackSmsNumber: appConfig?.fallbackSmsNumber || '9442211279',
        loading,
        apiUrl,
        login,
        logout,
        updateApiUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
