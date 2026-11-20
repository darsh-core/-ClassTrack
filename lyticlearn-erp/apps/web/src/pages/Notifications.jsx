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

  // Circulars state
  const [notifications, setNotifications] = useState([
    {
      id: '1',
      title: 'End Semester Exam Schedule Released',
      body: 'Autonomous End Semester Examinations for III Year IT (Section E) will commence from Nov 10, 2026. Hall tickets available for download.',
      created_at: '2026-10-24T09:00:00.000Z',
      read: false,
      priority: 'HIGH'
    },
    {
      id: '2',
      title: 'Department Faculty Meeting',
      body: 'Review of continuous internal assessment marks and laboratory record submissions scheduled for Friday at 3:30 PM in Seminar Hall.',
      created_at: '2026-10-22T14:30:00.000Z',
      read: true,
      priority: 'MEDIUM'
    },
    {
      id: '3',
      title: 'Tuition & Van Fee Reconciliation Complete',
      body: '100% of tuition and transport fee invoices for Odd Semester 2026-27 have been verified and reconciled.',
      created_at: '2026-10-20T11:15:00.000Z',
      read: true,
      priority: 'NORMAL'
    },
    {
      id: '4',
      title: 'Hackathon Registration Open: KRISHNECS 2026',
      body: 'Students of Information Technology are invited to submit project prototypes for the National Level 24-hr Hackathon.',
      created_at: '2026-10-18T16:00:00.000Z',
      read: true,
      priority: 'NORMAL'
    }
  ]);

  // SMS Dispatches State
  const [dispatches, setDispatches] = useState([]);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsSearch, setSmsSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (activeTab === 'SMS_DISPATCHES') {
      loadSmsDispatches();
    }
  }, [activeTab]);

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

  const markAllRead = () => {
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
        <div style={{ display: 'flex', gap: 8, background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
          <button
            type="button"
            onClick={() => setActiveTab('CIRCULARS')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              border: 'none',
              background: activeTab === 'CIRCULARS' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'CIRCULARS' ? 'var(--brand-blue)' : 'var(--text-muted)',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: activeTab === 'CIRCULARS' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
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
              background: activeTab === 'SMS_DISPATCHES' ? '#ffffff' : 'transparent',
              color: activeTab === 'SMS_DISPATCHES' ? '#ea580c' : '#64748b',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: activeTab === 'SMS_DISPATCHES' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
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
                backgroundColor: '#F1F5F9',
                color: '#0F172A',
                border: '1px solid #E2E8F0',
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
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  backgroundColor: n.read ? '#FFFFFF' : '#F0F9FF',
                  borderRadius: '16px',
                  padding: '18px 20px',
                  border: '1px solid',
                  borderColor: n.read ? '#E2E8F0' : '#BAE6FD',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: n.read ? '#F1F5F9' : '#0284C7',
                    color: n.read ? '#64748B' : '#FFFFFF',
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
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0F172A' }}>{n.title}</h4>
                    <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                      {new Date(n.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: '20px' }}>{n.body}</p>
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
              background: '#ffffff',
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ position: 'relative', flex: 1, minWidth: 260, maxWidth: 450 }}>
              <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 11 }} />
              <input
                type="text"
                placeholder="Search by student name, roll no, parent phone, or teacher..."
                value={smsSearch}
                onChange={(e) => setSmsSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 36px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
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
                background: '#f8fafc',
                color: '#334155',
                border: '1px solid #cbd5e1',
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
            <div style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
              <RefreshCw size={24} className="spin" style={{ margin: '0 auto 10px' }} />
              <p style={{ fontWeight: 600 }}>Loading dispatched SMS messages from database...</p>
            </div>
          ) : filteredDispatches.length === 0 ? (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '48px 24px',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <MessageSquare size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>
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
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '14px 18px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
                            {item.student_name || 'Student'}
                          </span>
                          {item.admission_number && (
                            <span style={{ fontSize: '11px', background: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              {item.admission_number}
                            </span>
                          )}
                          {item.class_name && (
                            <span style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                              {item.class_name} {item.section_name ? `• ${item.section_name}` : ''}
                            </span>
                          )}
                          {item.period_number && (
                            <span style={{ fontSize: '11px', background: '#fff7ed', color: '#c2410c', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                              Period {item.period_number}
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4, fontSize: '12px', color: '#64748b', flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} color="#0284c7" />
                            Recipient: <strong style={{ color: '#0f172a' }}>{item.recipient_phone}</strong> ({item.recipient_name || 'Parent'})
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
                            background: '#dcfce7',
                            color: '#166534',
                            border: '1px solid #bbf7d0',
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
                            background: '#f8fafc',
                            border: '1px solid #cbd5e1',
                            borderRadius: 6,
                            padding: '4px 8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: '#475569',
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
                          background: '#f8fafc',
                          borderRadius: 8,
                          border: '1px solid #e2e8f0',
                          fontSize: '12.5px',
                          color: '#1e293b',
                          lineHeight: 1.5,
                        }}
                      >
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                          Message Text Delivered to Parent Default Messaging App:
                        </div>
                        {item.message_text}
                        <div style={{ marginTop: 8, fontSize: '10.5px', color: '#94a3b8', display: 'flex', gap: 12 }}>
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
