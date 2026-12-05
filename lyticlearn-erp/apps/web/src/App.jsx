import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

import AppLayout from './components/layout/AppLayout';
import LoadingSpinner from './components/common/LoadingSpinner';
import AppInProgress from './components/common/AppInProgress';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Academics from './pages/Academics';
import Attendance from './pages/Attendance';
import Timetable from './pages/Timetable';
import Examinations from './pages/Examinations';
import Homework from './pages/Homework';
import Fees from './pages/Fees';
import Parents from './pages/Parents';
import Leaves from './pages/Leaves';
import Announcements from './pages/Announcements';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import FacultyAttendance from './pages/FacultyAttendance';
import StudentRoster from './pages/StudentRoster';
import Results from './pages/Results';
import AcademicCalendar from './pages/AcademicCalendar';
import Notifications from './pages/Notifications';
import Classroom from './pages/Classroom';
import StudentProfile from './pages/StudentProfile';
import TeacherProfile from './pages/TeacherProfile';

function ProfileRouter() {
  const { role } = useAuth();
  if (role === 'TEACHER' || role === 'HOD') {
    return <TeacherProfile />;
  }
  return <StudentProfile />;
}

function TrialFeatureGate({ featureName, children }) {
  const { isTrial } = useAuth();
  if (isTrial) {
    return <AppInProgress featureName={featureName} />;
  }
  return children;
}

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, role } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            }
          />

          {/* Protected Application Layout */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students" element={<TrialFeatureGate featureName="Students Directory"><Students /></TrialFeatureGate>} />
            <Route path="teachers" element={<TrialFeatureGate featureName="Teachers Directory"><Teachers /></TrialFeatureGate>} />
            <Route path="academics" element={<TrialFeatureGate featureName="Class & Section"><Academics /></TrialFeatureGate>} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="faculty-attendance" element={<TrialFeatureGate featureName="Faculty Attendance"><FacultyAttendance /></TrialFeatureGate>} />
            <Route
              path="student-roster"
              element={
                <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']}>
                  <TrialFeatureGate featureName="Student Roster"><StudentRoster /></TrialFeatureGate>
                </ProtectedRoute>
              }
            />
            <Route path="timetable" element={<Timetable />} />
            <Route path="calendar" element={<AcademicCalendar />} />
            <Route path="examinations" element={<TrialFeatureGate featureName="Examinations"><Examinations /></TrialFeatureGate>} />
            <Route path="results" element={<TrialFeatureGate featureName="Results"><Results /></TrialFeatureGate>} />
            <Route path="homework" element={<TrialFeatureGate featureName="Homework"><Homework /></TrialFeatureGate>} />
            <Route path="fees" element={<TrialFeatureGate featureName="Fees"><Fees /></TrialFeatureGate>} />
            <Route path="parents" element={<Parents />} />
            <Route path="leaves" element={<TrialFeatureGate featureName="Leave Requests"><Leaves /></TrialFeatureGate>} />
            <Route path="announcements" element={<TrialFeatureGate featureName="Announcements"><Announcements /></TrialFeatureGate>} />
            <Route
              path="reports"
              element={
                <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']}>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route path="settings" element={<TrialFeatureGate featureName="Settings"><Settings /></TrialFeatureGate>} />
            <Route path="classroom" element={<TrialFeatureGate featureName="Digital Classroom"><Classroom /></TrialFeatureGate>} />
            <Route path="profile" element={<ProfileRouter />} />
            <Route path="teacher-profile" element={<TeacherProfile />} />
            <Route path="teachers/:id" element={<TrialFeatureGate featureName="Faculty Dossier"><TeacherProfile /></TrialFeatureGate>} />
            <Route path="notifications" element={<TrialFeatureGate featureName="Notifications"><Notifications /></TrialFeatureGate>} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
  );
}
