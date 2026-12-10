/**
 * Mobile API Service
 * Shared client for Android mobile app communicating with LyticLearn ERP backend.
 */

import { getBaseUrl, setBaseUrl, DEFAULT_API_URLS } from '../config/apiConfig';

let authToken: string | null = null;
const networkListeners = new Set<(lowNetwork: boolean) => void>();

export function subscribeNetworkStatus(cb: (lowNetwork: boolean) => void) {
  networkListeners.add(cb);
  return () => {
    networkListeners.delete(cb);
  };
}

function notifyNetworkStatus(lowNetwork: boolean) {
  networkListeners.forEach((cb) => {
    try {
      cb(lowNetwork);
    } catch {
      // Ignore listener errors
    }
  });
}

export function setToken(token: string | null) {
  authToken = token;
}

export function getToken(): string | null {
  return authToken;
}

async function request(endpoint: string, options: RequestInit = {}) {
  const currentUrl = getBaseUrl();
  const candidateBases = Array.from(
    new Set([
      currentUrl,
      DEFAULT_API_URLS.LOCALHOST,
      DEFAULT_API_URLS.PHYSICAL_LAN,
      DEFAULT_API_URLS.EMULATOR,
    ])
  );

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let lastError: any = null;

  for (let i = 0; i < candidateBases.length; i++) {
    const base = candidateBases[i];
    const url = `${base}${endpoint}`;

    const controller = new AbortController();
    // Shorter timeout for discovery attempts, 10s for the primary
    const timeoutMs = i === 0 ? 8000 : 3500;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      notifyNetworkStatus(false);

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error: any = new Error(data.message || `Request failed (${response.status})`);
        error.status = response.status;
        error.data = data;
        // Server responded with an HTTP status code, don't try other servers!
        throw error;
      }

      // If this was a fallback that worked, save it as current base URL
      if (base !== currentUrl) {
        setBaseUrl(base);
      }

      return data;
    } catch (err: any) {
      clearTimeout(timeoutId);
      notifyNetworkStatus(false);
      lastError = err;

      // If it's an HTTP error returned by the server (e.g. 401 Unauthorized), rethrow immediately
      if (err.status) {
        throw err;
      }

      // Genuine network failure (e.g. Network request failed, AbortError, connect refused)
      // Try next candidate URL in the loop
      continue;
    }
  }

  if (lastError?.name === 'AbortError') {
    throw new Error('Connection timeout: Unable to reach backend server. Check USB debugging or Wi-Fi.');
  }

  throw lastError || new Error('Network request failed');
}

export const mobileApi = {
  appConfig: {
    get: () => request('/app-config'),
  },
  getAppVersion: () => request('/app-version'),
  auth: {
    login: (credentials: { email: string; password: string; instituteCode?: string }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    forgotPassword: (email: string) =>
      request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (payload: { email: string; otp: string; newPassword: string }) =>
      request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
    changePassword: (currentPassword: string, newPassword: string) =>
      request('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
    me: () => request('/auth/me'),
  },
  dashboard: {
    get: (params = '') => request(`/dashboard${params ? (params.startsWith('?') ? params : `?${params}`) : ''}`),
  },
  academics: {
    getClasses: () => request('/academics/classes'),
    getSections: () => request('/academics/sections'),
    getSubjects: () => request('/academics/subjects'),
    getAcademicYears: () => request('/academics/academic-years'),
  },
  students: {
    getAll: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/students${q ? `?${q}` : ''}`);
    },
    getById: (id: string) => request(`/students/${id}`),
    getMyProfile: () => request('/students/profile/me'),
  },
  teachers: {
    getAll: () => request('/teachers'),
    getMyProfile: () => request('/teachers/my-profile'),
    getAssignments: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/teachers/assignments${q ? `?${q}` : ''}`);
    },
  },
  attendance: {
    getSessions: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/attendance/sessions${q ? `?${q}` : ''}`);
    },
    getSessionDetails: (id: string) => request(`/attendance/sessions/${id}`),
    mark: (data: any) => request('/attendance/sessions', { method: 'POST', body: JSON.stringify(data) }),
    getScheduledSlots: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/attendance/scheduled-slots${q ? `?${q}` : ''}`);
    },
    updateSessionStatus: (id: string, data: any) =>
      request(`/attendance/sessions/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
    getMyAttendance: () => request('/attendance/my-attendance'),
    getSummary: () => request('/attendance/summary'),
    getSmsDispatches: () => request('/attendance/sms-dispatches'),
    dispatchSms: (data: any) => request('/attendance/dispatch-sms', { method: 'POST', body: JSON.stringify(data) }),
    dispatchBatchSms: (data: any) => request('/attendance/dispatch-batch-sms', { method: 'POST', body: JSON.stringify(data) }),
  },
  timetable: {
    get: (params = '') => request(`/timetable${params ? `?${params}` : ''}`),
    getFacultySchedule: (params = '') => request(`/timetable/faculty-schedule${params ? `?${params}` : ''}`),
    markPeriod: (data: any) => request('/timetable/mark-period', { method: 'POST', body: JSON.stringify(data) }),
  },
  homework: {
    getAll: () => request('/homework'),
  },
  fees: {
    getInvoices: () => request('/fees/invoices'),
    getSummary: () => request('/fees/summary'),
  },
  announcements: {
    getAll: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/announcements${q ? `?${q}` : ''}`);
    },
    create: (data: { title: string; message: string; targetType?: string; sectionId?: string }) =>
      request('/announcements', { method: 'POST', body: JSON.stringify(data) }),
    getNotifications: () => request('/announcements/notifications'),
    markNotificationRead: (id: string) =>
      request(`/announcements/notifications/${id}/read`, { method: 'PUT' }),
  },
  calendar: {
    get: (params = '') => request(`/academics/calendar${params ? `?${params}` : ''}`),
    getEvents: () => request('/academics/calendar-events'),
  },
  examinations: {
    getExams: () => request('/examinations'),
    getExamSubjects: (examId: string) => request(`/examinations/${examId}/subjects`),
    getSubjectMarks: (examSubjectId: string, component?: string) =>
      request(`/examinations/subjects/${examSubjectId}/marks${component ? `?component=${component}` : ''}`),
    recordMarks: (examSubjectId: string, data: any) =>
      request(`/examinations/subjects/${examSubjectId}/marks`, { method: 'POST', body: JSON.stringify(data) }),
    getMyResults: () => request('/examinations/my-results'),
    getClassResults: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/examinations/class-results${q ? `?${q}` : ''}`);
    },
    getMyHallTicket: (examId?: string) =>
      request(`/examinations/my-hallticket${examId ? `?examId=${examId}` : ''}`),
    getHallTicket: (studentId: string, examId?: string) =>
      request(`/examinations/halltickets/${studentId}${examId ? `?examId=${examId}` : ''}`),
  },
  classroom: {
    getCourses: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/classroom/courses${q ? `?${q}` : ''}`);
    },
    getPosts: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/classroom/posts${q ? `?${q}` : ''}`);
    },
    createPost: (data: any) => request('/classroom/posts', { method: 'POST', body: JSON.stringify(data) }),
    submitAssignment: (postId: string, data: any) => request(`/classroom/posts/${postId}/submit`, { method: 'POST', body: JSON.stringify(data) }),
    getSubmissions: (postId: string) => request(`/classroom/posts/${postId}/submissions`),
    gradeSubmission: (submissionId: string, data: any) => request(`/classroom/submissions/${submissionId}/grade`, { method: 'POST', body: JSON.stringify(data) }),
    getPeople: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/classroom/people${q ? `?${q}` : ''}`);
    },
  },
  leaves: {
    getAll: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/leaves${q ? `?${q}` : ''}`);
    },
    submit: (data: any) => request('/leaves', { method: 'POST', body: JSON.stringify(data) }),
    review: (id: string, status: string, remarks?: string) =>
      request(`/leaves/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, remarks }) }),
  },
  reports: {
    getStudents: () => request('/reports/students'),
    getAttendance: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/reports/attendance${q ? `?${q}` : ''}`);
    },
    getAttendanceAnalytics: (params: Record<string, any> = {}) => {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
      const q = new URLSearchParams(clean).toString();
      return request(`/reports/attendance/analytics${q ? `?${q}` : ''}`);
    },
    searchStudentAttendance: (q: string) =>
      request(`/reports/student-attendance?q=${encodeURIComponent(q)}`),
    getStudentAttendanceExcelUrl: (studentId: string) => {
      const q = new URLSearchParams({ studentId, token: authToken || '' }).toString();
      return `${getBaseUrl()}/reports/student-attendance/export-excel?${q}`;
    },
    getAttendanceExcelUrl: (params: Record<string, any> = {}) => {
      const clean = Object.fromEntries(
        Object.entries({ ...params, token: authToken || '' }).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const q = new URLSearchParams(clean).toString();
      return `${getBaseUrl()}/reports/attendance/export-excel${q ? `?${q}` : ''}`;
    },
    getFees: () => request('/reports/fees'),
  },
  settings: {
    get: () => request('/settings'),
  },
  parents: {
    getAll: (params: Record<string, any> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/parents${q ? `?${q}` : ''}`);
    },
    getById: (id: string) => request(`/parents/${id}`),
  },
};
