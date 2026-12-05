/**
 * LyticLearn ERP - Web API Client
 * Automatically manages authentication tokens and handles responses.
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('lytic_token') || sessionStorage.getItem('lytic_token');
}

export function setAuthToken(token, persist = true) {
  if (persist) {
    localStorage.setItem('lytic_token', token);
  } else {
    sessionStorage.setItem('lytic_token', token);
  }
}

export function clearAuthToken() {
  localStorage.removeItem('lytic_token');
  sessionStorage.removeItem('lytic_token');
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && data.expired) {
        clearAuthToken();
        window.location.href = '/login?expired=true';
      }
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (err) {
    throw err;
  }
}

export const api = {
  // App Config
  appConfig: {
    get: () => request('/app-config'),
  },

  // Authentication & Registration
  auth: {
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),
    register: (schoolData) => request('/register', { method: 'POST', body: JSON.stringify(schoolData) }),
  },

  // Dashboard
  dashboard: {
    get: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/dashboard${qs ? `?${qs}` : ''}`);
    },
  },

  // Academics
  academics: {
    getAcademicYears: () => request('/academics/academic-years'),
    createAcademicYear: (data) => request('/academics/academic-years', { method: 'POST', body: JSON.stringify(data) }),
    getClasses: (academicYearId) => request(`/classes${academicYearId ? `?academicYearId=${academicYearId}` : ''}`),
    createClass: (data) => request('/classes', { method: 'POST', body: JSON.stringify(data) }),
    getSections: (classId) => request(`/sections${classId ? `?classId=${classId}` : ''}`),
    createSection: (data) => request('/sections', { method: 'POST', body: JSON.stringify(data) }),
    getSubjects: () => request('/subjects'),
    createSubject: (data) => request('/subjects', { method: 'POST', body: JSON.stringify(data) }),
  },

  // Students
  students: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/students${qs ? `?${qs}` : ''}`);
    },
    getById: (id) => request(`/students/${id}`),
    getMyProfile: () => request('/students/profile/me'),
    create: (data) => request('/students', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },

  // Teachers
  teachers: {
    getMyProfile: () => request('/teachers/my-profile'),
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/teachers${qs ? `?${qs}` : ''}`);
    },
    getById: (id) => request(`/teachers/${id}`),
    create: (data) => request('/teachers', { method: 'POST', body: JSON.stringify(data) }),
    getAssignments: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/teachers/assignments${qs ? `?${qs}` : ''}`);
    },
    createAssignment: (data) => request('/teachers/assignments', { method: 'POST', body: JSON.stringify(data) }),
    deleteAssignment: (id) => request(`/teachers/assignments/${id}`, { method: 'DELETE' }),
  },

  // Attendance
  attendance: {
    getMyAttendance: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/attendance/my-attendance${qs ? `?${qs}` : ''}`);
    },
    getSessions: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/attendance/sessions${qs ? `?${qs}` : ''}`);
    },
    getSession: (id) => request(`/attendance/sessions/${id}`),
    mark: (data) => request('/attendance/sessions', { method: 'POST', body: JSON.stringify(data) }),
    getScheduledSlots: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/attendance/scheduled-slots${qs ? `?${qs}` : ''}`);
    },
    updateSessionStatus: (id, data) => request(`/attendance/sessions/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
    getAuditLogs: () => request('/attendance/audit-logs'),
    dispatchSms: (data) => request('/attendance/dispatch-sms', { method: 'POST', body: JSON.stringify(data) }),
    dispatchBatchSms: (data) => request('/attendance/dispatch-batch-sms', { method: 'POST', body: JSON.stringify(data) }),
    getSmsDispatches: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/attendance/sms-dispatches${qs ? `?${qs}` : ''}`);
    },
    getSummary: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/attendance/summary${qs ? `?${qs}` : ''}`);
    },
  },

  // Timetable
  timetable: {
    get: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/timetable${qs ? `?${qs}` : ''}`);
    },
    getFacultySchedule: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/timetable/faculty-schedule${qs ? `?${qs}` : ''}`);
    },
    markPeriod: (data) => request('/timetable/mark-period', { method: 'POST', body: JSON.stringify(data) }),
    dispatchSms: (data) => request('/timetable/dispatch-sms', { method: 'POST', body: JSON.stringify(data) }),
    dispatchBatchSms: (data) => request('/timetable/dispatch-batch-sms', { method: 'POST', body: JSON.stringify(data) }),
    getSmsDispatches: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/timetable/sms-dispatches${qs ? `?${qs}` : ''}`);
    },
    create: (data) => request('/timetable', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id) => request(`/timetable/${id}`, { method: 'DELETE' }),
  },

  // Examinations
  examinations: {
    getMyResults: () => request('/examinations/my-results'),
    getClassResults: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/examinations/class-results${qs ? `?${qs}` : ''}`);
    },
    getExams: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/examinations${qs ? `?${qs}` : ''}`);
    },
    createExam: (data) => request('/examinations', { method: 'POST', body: JSON.stringify(data) }),
    updateExamStatus: (id, status) => request(`/examinations/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    getExamSubjects: (examId, sectionId) => request(`/examinations/${examId}/subjects${sectionId ? `?sectionId=${sectionId}` : ''}`),
    addExamSubject: (examId, data) => request(`/examinations/${examId}/subjects`, { method: 'POST', body: JSON.stringify(data) }),
    getSubjectMarks: (examSubjectId, component = 'END_SEM') => request(`/examinations/subjects/${examSubjectId}/marks?component=${encodeURIComponent(component)}`),
    recordMarks: (examSubjectId, data) => request(`/examinations/subjects/${examSubjectId}/marks`, { method: 'POST', body: JSON.stringify(data) }),
    getStudentReportCard: (studentId, examId) => request(`/examinations/students/${studentId}/report-card${examId ? `?examId=${examId}` : ''}`),
    
    // Seating Allocation & Hall Tickets
    allocateSeating: (examId, data = {}) => request(`/examinations/${examId}/allocate-seating`, { method: 'POST', body: JSON.stringify(data) }),
    getSeatingAllocations: (examId, params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/examinations/${examId}/seating-allocations${qs ? `?${qs}` : ''}`);
    },
    getHalls: () => request('/examinations/halls'),
    getHallTicket: (studentId, examId) => request(`/examinations/halltickets/${studentId}${examId ? `?examId=${examId}` : ''}`),
    getMyHallTicket: (examId) => request(`/examinations/my-hallticket${examId ? `?examId=${examId}` : ''}`),
  },

  // Homework
  homework: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/homework${qs ? `?${qs}` : ''}`);
    },
    getById: (id) => request(`/homework/${id}`),
    create: (data) => request('/homework', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id) => request(`/homework/${id}`, { method: 'DELETE' }),
  },

  // Fees
  fees: {
    getStructures: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/fees/structures${qs ? `?${qs}` : ''}`);
    },
    createStructure: (data) => request('/fees/structures', { method: 'POST', body: JSON.stringify(data) }),
    getInvoices: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/fees/invoices${qs ? `?${qs}` : ''}`);
    },
    getInvoice: (id) => request(`/fees/invoices/${id}`),
    createInvoice: (data) => request('/fees/invoices', { method: 'POST', body: JSON.stringify(data) }),
    recordPayment: (data) => request('/fees/payments', { method: 'POST', body: JSON.stringify(data) }),
    getSummary: () => request('/fees/summary'),
  },

  // Parents
  parents: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/parents${qs ? `?${qs}` : ''}`);
    },
    getById: (id) => request(`/parents/${id}`),
    create: (data) => request('/parents', { method: 'POST', body: JSON.stringify(data) }),
    linkStudent: (parentId, data) => request(`/parents/${parentId}/students`, { method: 'POST', body: JSON.stringify(data) }),
  },

  // Leaves
  leaves: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/leaves${qs ? `?${qs}` : ''}`);
    },
    submit: (data) => request('/leaves', { method: 'POST', body: JSON.stringify(data) }),
    review: (id, status) => request(`/leaves/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  },

  // Announcements & Notifications
  announcements: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/announcements${qs ? `?${qs}` : ''}`);
    },
    create: (data) => request('/announcements', { method: 'POST', body: JSON.stringify(data) }),
    getNotifications: () => request('/announcements/notifications'),
    markNotificationRead: (id) => request(`/announcements/notifications/${id}/read`, { method: 'PUT' }),
  },

  // Reports
  reports: {
    getStudents: () => request('/reports/students'),
    getAttendance: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/reports/attendance${qs ? `?${qs}` : ''}`);
    },
    getAttendanceAnalytics: (params = {}) => {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
      const qs = new URLSearchParams(clean).toString();
      return request(`/reports/attendance/analytics${qs ? `?${qs}` : ''}`);
    },
    downloadAttendanceExcel: async (params = {}) => {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
      const qs = new URLSearchParams(clean).toString();
      const token = getToken();
      const response = await fetch(`${BASE_URL}/reports/attendance/export-excel${qs ? `?${qs}` : ''}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `Excel export failed (${response.status})`);
      }
      const disp = response.headers.get('Content-Disposition') || '';
      const match = disp.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : `SKCT_Attendance_${params.reportType || 'complete'}.xlsx`;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    getFees: () => request('/reports/fees'),
  },

  // Settings
  settings: {
    get: () => request('/settings'),
    update: (key, value) => request(`/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) }),
  },

  // Academic Calendar & Events
  calendar: {
    get: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/academics/calendar${qs ? `?${qs}` : ''}`);
    },
    getEvents: () => request('/academics/calendar-events'),
  },

  // Digital Classroom
  classroom: {
    getCourses: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/classroom/courses${qs ? `?${qs}` : ''}`);
    },
    getPosts: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/classroom/posts${qs ? `?${qs}` : ''}`);
    },
    createPost: (data) => request('/classroom/posts', { method: 'POST', body: JSON.stringify(data) }),
    submitAssignment: (postId, data) => request(`/classroom/posts/${postId}/submit`, { method: 'POST', body: JSON.stringify(data) }),
    getSubmissions: (postId) => request(`/classroom/posts/${postId}/submissions`),
    gradeSubmission: (submissionId, data) => request(`/classroom/submissions/${submissionId}/grade`, { method: 'POST', body: JSON.stringify(data) }),
    getPeople: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/classroom/people${qs ? `?${qs}` : ''}`);
    },
  },
};
