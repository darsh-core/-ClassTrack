import React, { createContext, useContext, useState, useEffect } from 'react';
import { mobileApi, setToken as setApiToken } from '../services/mobileApi';
import { getBaseUrl, setBaseUrl } from '../config/apiConfig';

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

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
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
  const [loading, setLoading] = useState<boolean>(false);
  const [apiUrl, setApiUrlState] = useState<string>(getBaseUrl());

  useEffect(() => {
    setApiToken(token);
  }, [token]);

  const login = async (email: string, password: string, instituteCode?: string) => {
    setLoading(true);
    try {
      const res = await mobileApi.auth.login({ email, password, instituteCode });
      if (res.success && res.token) {
        setToken(res.token);
        setApiToken(res.token);
        setUser(res.user);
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
