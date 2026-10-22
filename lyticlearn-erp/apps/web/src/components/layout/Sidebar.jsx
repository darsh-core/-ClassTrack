import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  Clock,
  Award,
  FileText,
  CreditCard,
  UserCheck,
  CalendarDays,
  Bell,
  BarChart3,
  Settings as SettingsIcon,
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const role = user?.role;

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ALL'] },
    { label: 'Students', path: '/students', icon: GraduationCap, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER'] },
    { label: 'Teachers', path: '/teachers', icon: Users, roles: ['SCHOOL_ADMIN', 'PRINCIPAL'] },
    { label: 'Academics', path: '/academics', icon: BookOpen, roles: ['SCHOOL_ADMIN', 'PRINCIPAL'] },
    { label: 'Attendance', path: '/attendance', icon: CalendarCheck, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT'] },
    { label: 'Timetable', path: '/timetable', icon: Clock, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER'] },
    { label: 'Examinations', path: '/examinations', icon: Award, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT'] },
    { label: 'Homework', path: '/homework', icon: FileText, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT'] },
    { label: 'Fees & Finance', path: '/fees', icon: CreditCard, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'PARENT'] },
    { label: 'Parents', path: '/parents', icon: UserCheck, roles: ['SCHOOL_ADMIN', 'PRINCIPAL'] },
    { label: 'Leave Requests', path: '/leaves', icon: CalendarDays, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'PARENT'] },
    { label: 'Announcements', path: '/announcements', icon: Bell, roles: ['ALL'] },
    { label: 'Reports', path: '/reports', icon: BarChart3, roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT'] },
    { label: 'Settings', path: '/settings', icon: SettingsIcon, roles: ['SCHOOL_ADMIN', 'PRINCIPAL'] },
  ];

  const allowedNav = navItems.filter((item) => {
    if (item.roles.includes('ALL')) return true;
    return item.roles.includes(role);
  });

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="logo-badge">L</div>
        <div className="brand-text">
          <h1>LyticLearn ERP</h1>
          <p>School SaaS</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {allowedNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="institute-badge">
          <div className="institute-name">{user?.institute?.name || 'ViviDarsh Public School'}</div>
          <div className="institute-code">{user?.institute?.code || 'VIVIDARSH001'}</div>
        </div>
      </div>
    </aside>
  );
}
