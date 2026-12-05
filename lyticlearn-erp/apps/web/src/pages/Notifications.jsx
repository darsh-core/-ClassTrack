import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Bell,
  Check,
  Clock,
  Info,
  AlertTriangle,
  ShieldCheck,
  Send,
  MessageSquare,
  Search,
  RefreshCw,
  Phone,
  User,
  Calendar,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function Notifications() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('CIRCULARS'); // 'CIRCULARS' | 'SMS_DISPATCHES'

  // Circulars & Notifications state fetched strictly from DB
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(true);

  // SMS Dispatches State
  const [dispatches, setDispatches] = useState([]);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsSearch, setSmsSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (activeTab === 'SMS_DISPATCHES') {
      loadSmsDispatches();
    }
  }, [activeTab]);

  async function loadNotifications() {
    try {
      setNotifLoading(true);
      const [nRes, aRes] = await Promise.all([
        api.announcements.getNotifications().catch(() => ({ notifications: [] })),
        api.announcements.getAll().catch(() => ({ announcements: [] })),
      ]);

      const dbNotifs = (nRes.notifications || []).map((n) => ({
        id: n.id,
        title: n.title || 'System Notification',
        body: n.message || n.body || '',
        created_at: n.created_at,
        read: Boolean(n.is_read),
        source: 'notification',
      }));

      const dbAnns = (aRes.announcements || []).map((a) => ({
        id: `ann-${a.id}`,
        title: a.title,
        body: a.message,
        created_at: a.published_at || a.created_at,
        read: true,
        source: 'announcement',
      }));

      setNotifications([...dbNotifs, ...dbAnns]);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setNotifications([]);
    } finally {
      setNotifLoading(false);
    }
  }

  async function loadSmsDispatches() {
    try {
      setSmsLoading(true);
      const res = await api.attendance.getSmsDispatches({ limit: 100 });
      if (res.success) {
        setDispatches(res.dispatches || []);
      }
    } catch (err) {
      console.error('Failed to load SMS dispatches:', err);
    } finally {
      setSmsLoading(false);
    }
  }

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read && n.source === 'notification');
    await Promise.all(unread.map((n) => api.announcements.markNotificationRead(n.id).catch(() => null)));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const filteredDispatches = dispatches.filter((d) => {
    if (!smsSearch.trim()) return true;
    const q = smsSearch.toLowerCase();
    return (
      (d.student_name && d.student_name.toLowerCase().includes(q)) ||
      (d.admission_number && d.admission_number.toLowerCase().includes(q)) ||
      (d.recipient_phone && d.recipient_phone.includes(q)) ||
      (d.recipient_name && d.recipient_name.toLowerCase().includes(q)) ||
      (d.message_text && d.message_text.toLowerCase().includes(q)) ||
      (d.dispatched_by_name && d.dispatched_by_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            Notifications & Dispatch Center
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Circulars & Parent SMS Records
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: 8, background: 'var(--bg-subtle)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
          <button
            type="button"
            onClick={() => setActiveTab('CIRCULARS')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              background: activeTab === 'CIRCULARS' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'CIRCULARS' ? 'var(--brand-l20)' : 'var(--text-muted)',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: activeTab === 'CIRCULARS' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Bell size={15} />
            <span>System Circulars ({notifications.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SMS_DISPATCHES')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              background: activeTab === 'SMS_DISPATCHES' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'SMS_DISPATCHES' ? 'var(--brand-l20)' : 'var(--text-muted)',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: activeTab === 'SMS_DISPATCHES' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Send size={15} />
            <span>Sent SMS Dispatches ({dispatches.length})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: System Circulars */}
      {activeTab === 'CIRCULARS' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
            <button
              onClick={markAllRead}
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Mark all as read
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifLoading ? (
              <div style={{ padding: '40px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                Loading notifications from database...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                No notifications or department circulars found in database.
              </div>
            ) : notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  backgroundColor: n.read ? 'var(--bg-card)' : 'rgba(0, 106, 204, 0.12)',
                  borderRadius: '16px',
                  padding: '18px 20px',
                  border: '1px solid',
                  borderColor: n.read ? 'var(--border-color)' : 'var(--brand-d20)',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: n.read ? 'var(--bg-subtle)' : 'var(--brand-d20)',
                    color: n.read ? 'var(--text-muted)' : '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Bell size={18} />
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>{n.title}</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(n.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '20px' }}>{n.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Sent SMS Dispatches */}
      {activeTab === 'SMS_DISPATCHES' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Search & Actions Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              background: 'var(--bg-card)',
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: 260, maxWidth: 450 }}>
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: 11 }} />
              <input
                type="text"
                placeholder="Search by student name, roll no, parent phone, or teacher..."
                value={smsSearch}
                onChange={(e) => setSmsSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 36px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
            </div>

            <button
              type="button"
              onClick={loadSmsDispatches}
              disabled={smsLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={13} className={smsLoading ? 'spin' : ''} />
              <span>{smsLoading ? 'Refreshing...' : 'Refresh Log'}</span>
            </button>
          </div>

          {/* Dispatches List */}
          {smsLoading ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              <RefreshCw size={24} className="spin" style={{ margin: '0 auto 10px' }} />
              <p style={{ fontWeight: 600 }}>Loading dispatched SMS messages from database...</p>
            </div>
          ) : filteredDispatches.length === 0 ? (
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '14px',
                padding: '48px 24px',
                textAlign: 'center',
                color: 'var(--text-muted)',
              }}
            >
              <MessageSquare size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                No SMS Dispatches Found
              </h3>
              <p style={{ fontSize: '13px' }}>
                {smsSearch ? 'No messages match your search term.' : 'Dispatched absentee messages will be recorded here automatically.'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredDispatches.map((item) => {
                const isExpanded = expandedId === item.id;
                const formattedTime = new Date(item.created_at).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                });

                return (
                  <div
                    key={item.id}
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      padding: '14px 18px',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                            {item.student_name || 'Student'}
                          </span>
                          {item.admission_number && (
                            <span style={{ fontSize: '11px', background: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              {item.admission_number}
                            </span>
                          )}
                          {item.class_name && (
                            <span style={{ fontSize: '11px', background: 'var(--bg-subtle)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                              {item.class_name} {item.section_name ? `• ${item.section_name}` : ''}
                            </span>
                          )}
                          {item.period_number && (
                            <span style={{ fontSize: '11px', background: 'rgba(234, 88, 12, 0.15)', color: '#FB923C', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              Period {item.period_number}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4, fontSize: '12px', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} color="var(--brand-l20)" />
                            Recipient: <strong style={{ color: 'var(--text-primary)' }}>{item.recipient_phone}</strong> ({item.recipient_name || 'Parent'})
                          </span>
                          <span>•</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <User size={12} />
                            Sender: <strong>{item.dispatched_by_name || 'Faculty / System'}</strong>
                          </span>
                          <span>•</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Calendar size={12} />
                            {formattedTime}
                          </span>
                        </div>
                      </div>

                      {/* Delivery Status Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: 'rgba(22, 163, 74, 0.15)',
                            color: '#22C55E',
                            border: '1px solid rgba(22, 163, 74, 0.3)',
                            padding: '3px 10px',
                            borderRadius: '16px',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          <CheckCircle2 size={12} />
                          <span>{item.status || 'DELIVERED'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderRadius: 6,
                            padding: '4px 8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Message Content */}
                    {isExpanded && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '12px 14px',
                          background: 'var(--bg-subtle)',
                          borderRadius: 8,
                          border: '1px solid var(--border-color)',
                          fontSize: '12.5px',
                          color: 'var(--text-primary)',
                          lineHeight: 1.5,
                        }}
                      >
                        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                          Message Text Delivered to Parent Default Messaging App:
                        </div>
                        {item.message_text}
                        <div style={{ marginTop: 8, fontSize: '10.5px', color: 'var(--text-muted)', display: 'flex', gap: 12 }}>
                          <span>Gateway Ref: {item.gateway_ref || 'SMS-GW-2026'}</span>
                          <span>Channel: {item.delivery_channel || 'GENERAL_SMS_GATEWAY'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
