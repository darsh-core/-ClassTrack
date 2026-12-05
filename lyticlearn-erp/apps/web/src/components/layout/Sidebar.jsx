import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import skctLogo from '../../assets/skct_logo.jpeg';
import {
  LayoutDashboard,
  CalendarCheck,
  UserCheck,
  Clock,
  CalendarDays,
  BookOpen,
  ClipboardList,
  BarChart3,
  Megaphone,
  Award,
  FileSpreadsheet,
  Users2,
  CreditCard,
  CalendarClock,
  GraduationCap,
  Users,
  Settings as SettingsIcon,
  Bell,
  FileText,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const role = user?.role;

  // Dedicated menu items for SCHOOL_ADMIN as requested
  const adminItems = [
    { label: 'Student Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Faculty Attendance', path: '/faculty-attendance', icon: UserCheck },
    { label: 'Timetable', path: '/timetable', icon: Clock },
    { label: 'Academic Calender', path: '/calendar', icon: CalendarDays },
    { label: 'Class & Section', path: '/academics', icon: BookOpen },
    { label: 'Student roster', path: '/student-roster', icon: ClipboardList },
    { label: 'Reports', path: '/reports', icon: BarChart3 },
    { label: 'Announcements', path: '/announcements', icon: Megaphone },
    { label: 'Examination', path: '/examinations', icon: Award },
    { label: 'Results', path: '/results', icon: FileSpreadsheet },
    { label: 'Parents', path: '/parents', icon: Users2 },
    { label: 'Fees', path: '/fees', icon: CreditCard },
    { label: 'Leave Requests', path: '/leaves', icon: CalendarClock },
    { label: 'Students', path: '/students', icon: GraduationCap },
    { label: 'Teachers', path: '/teachers', icon: Users },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', path: '/profile', icon: UserCheck },
    { label: 'Settings', path: '/settings', icon: SettingsIcon },
    { label: 'Notification', path: '/notifications', icon: Bell },
  ];

  // Dedicated menu items for HOD as requested
  const hodItems = [
    { label: 'Student Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Faculty Attendance', path: '/faculty-attendance', icon: UserCheck },
    { label: 'Timetable', path: '/timetable', icon: Clock },
    { label: 'Class & Section', path: '/academics', icon: BookOpen },
    { label: 'Student roster', path: '/student-roster', icon: ClipboardList },
    { label: 'Reports', path: '/reports', icon: BarChart3 },
    { label: 'Announcements', path: '/announcements', icon: Megaphone },
    { label: 'Examination', path: '/examinations', icon: Award },
    { label: 'Results', path: '/results', icon: FileSpreadsheet },
    { label: 'Parents', path: '/parents', icon: Users2 },
    { label: 'Leave Requests & Approval', path: '/leaves', icon: CalendarClock },
    { label: 'Students', path: '/students', icon: GraduationCap },
    { label: 'Teachers', path: '/teachers', icon: Users },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'My Profile', path: '/profile', icon: UserCheck },
    { label: 'Settings', path: '/settings', icon: SettingsIcon },
    { label: 'Notification', path: '/notifications', icon: Bell },
    { label: 'Academic Calender', path: '/calendar', icon: CalendarDays },
  ];

  // Dedicated menu items for STUDENT as requested
  const studentItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Academic Calender', path: '/calendar', icon: CalendarDays },
    { label: 'Timetable', path: '/timetable', icon: Clock },
    { label: 'Exams', path: '/examinations', icon: Award },
    { label: 'Results', path: '/results', icon: FileSpreadsheet },
    { label: 'Fee', path: '/fees', icon: CreditCard },
    { label: 'Digital Classroom', path: '/classroom', icon: BookOpen },
    { label: 'Leave Approvals', path: '/leaves', icon: CalendarClock },
    { label: 'Announcements', path: '/announcements', icon: Megaphone },
    { label: 'Student profile', path: '/profile', icon: UserCheck },
  ];

  // Dedicated menu items for TEACHER / FACULTY
  const teacherItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Digital Classroom', path: '/classroom', icon: BookOpen },
    { label: 'Student Attendance', path: '/attendance', icon: CalendarCheck },
    { label: 'Timetable', path: '/timetable', icon: Clock },
    { label: 'Academic Calendar', path: '/calendar', icon: CalendarDays },
    { label: 'Examinations & Marks', path: '/examinations', icon: Award },
    { label: 'Results & Grade Sheet', path: '/results', icon: FileSpreadsheet },
    { label: 'Leave Requests', path: '/leaves', icon: CalendarClock },
    { label: 'Student Roster', path: '/student-roster', icon: ClipboardList },
    { label: 'Parents Directory', path: '/parents', icon: Users2 },
    { label: 'Reports & Export', path: '/reports', icon: BarChart3 },
    { label: 'Announcements', path: '/announcements', icon: Megaphone },
    { label: 'My Faculty Profile', path: '/teacher-profile', icon: UserCheck },
  ];

  // Standard items for parents and others
  const otherItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ALL'] },
    { label: 'Attendance', path: '/attendance', icon: CalendarCheck, roles: ['TEACHER', 'PARENT', 'STUDENT'] },
    { label: 'Timetable', path: '/timetable', icon: Clock, roles: ['TEACHER', 'PARENT', 'STUDENT'] },
    { label: 'Examinations', path: '/examinations', icon: Award, roles: ['TEACHER', 'PARENT', 'STUDENT'] },
    { label: 'Homework', path: '/homework', icon: FileText, roles: ['TEACHER', 'PARENT', 'STUDENT'] },
    { label: 'Fees', path: '/fees', icon: CreditCard, roles: ['PARENT', 'STUDENT'] },
    { label: 'Leave Requests', path: '/leaves', icon: CalendarClock, roles: ['TEACHER', 'PARENT', 'STUDENT'] },
    { label: 'Announcements', path: '/announcements', icon: Megaphone, roles: ['ALL'] },
    { label: 'Academic Calender', path: '/calendar', icon: CalendarDays, roles: ['ALL'] },
  ];

  let allowedNav = otherItems.filter((item) => item.roles.includes(role) || item.roles.includes('ALL'));
  if (role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') {
    allowedNav = adminItems;
  } else if (role === 'HOD') {
    allowedNav = hodItems;
  } else if (role === 'TEACHER') {
    allowedNav = teacherItems;
  } else if (role === 'STUDENT') {
    allowedNav = studentItems;
  }

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} style={{ backgroundColor: '#003566' }}>
      <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px' }}>
        <img
          src={skctLogo}
          alt="SKCT Logo"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '8px',
            objectFit: 'contain',
            backgroundColor: '#FFFFFF',
            padding: '2px',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            flexShrink: 0,
          }}
        />
        <div className="brand-text" style={{ overflow: 'hidden' }}>
          <h1 style={{ fontSize: '15.5px', fontWeight: '800', letterSpacing: '-0.02em', color: '#FFFFFF', margin: 0, whiteSpace: 'nowrap' }}>
            SKCT CLASSTRACK
          </h1>
          <p style={{ fontSize: '10.5px', color: '#94A3B8', letterSpacing: '0.01em', margin: '2px 0 0', textTransform: 'none', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
            "Your Path to Excellence."
          </p>
        </div>
      </div>

      <nav className="sidebar-nav" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 150px)', paddingBottom: '20px' }}>
        {allowedNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
              style={{ padding: '9px 16px', fontSize: '13.5px' }}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.12)', padding: '16px' }}>
        <div className="institute-badge" style={{ backgroundColor: 'rgba(0, 0, 0, 0.25)', border: '1px solid rgba(255, 255, 255, 0.12)', padding: '10px 12px', borderRadius: '6px' }}>
          <div className="institute-name" style={{ fontSize: '12px', fontWeight: '700', color: '#F8FAFC', marginBottom: '2px' }}>
            {user?.institute?.name || 'Sri Krishna College of Technology'}
          </div>
          <div className="institute-code" style={{ fontSize: '10px', fontWeight: '700', color: '#73BCFF', letterSpacing: '0.04em' }}>
            {user?.institute?.code || 'SKCT26'} • {role}
          </div>
        </div>
      </div>
    </aside>
  );
}
