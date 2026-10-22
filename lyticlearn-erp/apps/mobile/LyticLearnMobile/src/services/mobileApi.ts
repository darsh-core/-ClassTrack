/**
 * Mobile API Service
 * Shared client for Android mobile app communicating with LyticLearn ERP backend.
 */

import { getBaseUrl } from '../config/apiConfig';

let authToken: string | null = null;

export function setToken(token: string | null) {
  authToken = token;
}

export function getToken(): string | null {
  return authToken;
}

async function request(endpoint: string, options: RequestInit = {}) {
  const url = `${getBaseUrl()}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error: any = new Error(data.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Connection timeout: Unable to reach backend server. Check your Wi-Fi and IP.');
    }
    throw err;
  }
}

export const mobileApi = {
  auth: {
    login: (credentials: { email: string; password: string; instituteCode?: string }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    me: () => request('/auth/me'),
  },
  dashboard: {
    get: () => request('/dashboard'),
  },
  students: {
    getAll: () => request('/students'),
  },
  teachers: {
    getAll: () => request('/teachers'),
  },
  attendance: {
    getSessions: () => request('/attendance/sessions'),
    getSummary: () => request('/attendance/summary'),
  },
  timetable: {
    get: (params = '') => request(`/timetable${params ? `?${params}` : ''}`),
  },
  homework: {
    getAll: () => request('/homework'),
  },
  fees: {
    getInvoices: () => request('/fees/invoices'),
    getSummary: () => request('/fees/summary'),
  },
  announcements: {
    getAll: () => request('/announcements'),
  },
};
