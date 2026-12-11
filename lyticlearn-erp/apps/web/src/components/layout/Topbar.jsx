import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Bell, LogOut, Menu, User, CheckCircle, Sun, Moon } from 'lucide-react';

export default function Topbar({ onToggleSidebar, pageTitle = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await api.announcements.getNotifications();
        if (res.success && Array.isArray(res.notifications)) {
          setNotifications(res.notifications);
          setUnreadCount(res.notifications.filter((n) => !n.read_at).length);
        }
      } catch (err) {
        // Silently handle notification fetch
      }
    }

    fetchNotifications();
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleMarkRead(id) {
    try {
      await api.announcements.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error(err);
    }
  }

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="btn btn-secondary btn-sm"
          style={{ display: 'none' }}
          id="mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation"
        >
          <Menu size={18} />
        </button>
        <h2 className="page-title">{pageTitle}</h2>
      </div>

      <div className="topbar-right">
        {/* Theme Toggle Button */}
        <button
          className="btn btn-secondary btn-sm theme-toggle-btn"
          style={{
            padding: 8,
            borderRadius: '50%',
            color: isDark ? 'var(--brand-l40)' : 'var(--brand-d20)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications Dropdown */}
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button
            className="btn btn-secondary btn-sm"
            style={{ position: 'relative', padding: 8, borderRadius: '50%' }}
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 16,
                  height: 16,
                  backgroundColor: '#ef4444',
                  color: 'white',
                  borderRadius: '50%',
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 42,
                width: 320,
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border-color)',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Notifications</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {unreadCount} unread
                </span>
              </div>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                    No new notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '10px 14px',
                        borderBottom: '1px solid var(--border-color)',
                        backgroundColor: n.read_at ? 'var(--bg-card)' : 'var(--brand-blue-subtle)',
                        fontSize: 12,
                        display: 'flex',
                        gap: 8,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{n.title}</div>
                        <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{n.message}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: 10, marginTop: 4 }}>
                          {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      {!n.read_at && (
                        <button
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--brand-blue)' }}
                          onClick={() => handleMarkRead(n.id)}
                          title="Mark read"
                        >
                          <CheckCircle size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div
          className="user-profile-btn"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate((user?.role === 'STUDENT' || user?.role === 'TEACHER' || user?.role === 'HOD') ? '/profile' : '/settings')}
          title="View Profile Dossier"
        >
          <div className="user-avatar">{initials}</div>
          <div className="user-details">
            <div className="user-name">{user?.fullName || 'User'}</div>
            <div className="user-role-tag">{user?.roleName || user?.role || 'User'}</div>
          </div>
        </div>

        {/* Logout Action */}
        <button
          className="btn btn-secondary btn-sm"
          onClick={logout}
          title="Sign out of Lytic's AMS"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}
