import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const titleMap = {
    '/dashboard': 'Dashboard Overview',
    '/students': 'Student Directory & Profiles',
    '/teachers': 'Faculty & Staff Management',
    '/academics': 'Academic Classes & Sections',
    '/attendance': 'Daily Attendance Records',
    '/timetable': 'Class & Teacher Timetable',
    '/examinations': 'Examinations & Report Cards',
    '/homework': 'Homework Assignments',
    '/fees': 'Fee Management & Invoices',
    '/parents': 'Parent & Guardian Accounts',
    '/leaves': 'Leave Applications & Approvals',
    '/announcements': 'School Bulletins & Notices',
    '/reports': 'Institutional Analytical Reports',
    '/settings': 'School Profile & Settings',
  };

  const currentPath = '/' + location.pathname.split('/')[1];
  const pageTitle = titleMap[currentPath] || 'LyticLearn ERP';

  return (
    <div className="app-container">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-wrapper">
        <Topbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          pageTitle={pageTitle}
        />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
