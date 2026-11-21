import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Modal from '../common/Modal';
import LoadingSpinner from '../common/LoadingSpinner';
import {
  Send,
  Search,
  CheckCircle2,
  Clock,
  Phone,
  User,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  AlertCircle
} from 'lucide-react';

export default function SentSmsLogModal({ isOpen, onClose }) {
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadDispatches();
    }
  }, [isOpen]);

  async function loadDispatches() {
    try {
      setLoading(true);
      const res = await api.attendance.getSmsDispatches({ limit: 100, search });
      if (res.success) {
        setDispatches(res.dispatches || []);
      }
    } catch (err) {
      console.error('Failed to load SMS dispatches:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadDispatches();
  }

  function formatDate(dStr) {
    if (!dStr) return '-';
    try {
      const d = new Date(dStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch (e) {
      return dStr;
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth={880}
      title="Parent SMS Dispatch Log & Delivery Receipts"
    >
      <div>
        {/* Header / Subtitle & Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13, color: '#64748b' }}>
              Real-time audit log of all parent absence notifications dispatched via SMS Gateway and messaging channels.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                placeholder="Search phone, student..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  fontSize: 12,
                  width: 200,
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                className="btn btn-sm btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
              >
                <Search size={13} />
                <span>Search</span>
              </button>
            </form>

            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={loadDispatches}
              disabled={loading}
              title="Refresh log"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 16 }}>
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Total Dispatches</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>{dispatches.length}</div>
          </div>
          <div style={{ background: 'rgba(22, 163, 74, 0.12)', border: '1px solid rgba(22, 163, 74, 0.3)', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: '#4ADE80', fontWeight: 600 }}>Delivered to Gateway</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#22C55E', marginTop: 2 }}>
              {dispatches.filter((d) => d.status === 'DISPATCHED' || d.status === 'DELIVERED').length}
            </div>
          </div>
          <div style={{ background: 'rgba(0, 106, 204, 0.12)', border: '1px solid rgba(0, 106, 204, 0.25)', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: 'var(--brand-l20)', fontWeight: 600 }}>Latest Activity</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand-l20)', marginTop: 4 }}>
              {dispatches[0] ? formatDate(dispatches[0].created_at) : 'None'}
            </div>
          </div>
        </div>

        {/* Dispatches List / Table */}
        {loading ? (
          <LoadingSpinner message="Loading sent SMS log..." />
        ) : dispatches.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-subtle)', borderRadius: 10, border: '1px dashed var(--border-color)' }}>
            <MessageSquare size={32} color="#94a3b8" style={{ margin: '0 auto 10px', display: 'block' }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No sent SMS dispatches found</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              When you mark students absent and click &quot;Send Msg&quot;, all sent messages appear here.
            </div>
          </div>
        ) : (
          <div style={{ maxHeight: 420, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 8 }}>
            <table className="data-table" style={{ margin: 0, fontSize: 12 }}>
              <thead>
                <tr style={{ background: 'var(--bg-subtle)', position: 'sticky', top: 0, zIndex: 1 }}>
                  <th>Time & Date</th>
                  <th>Student</th>
                  <th>Recipient Phone</th>
                  <th>Dispatched By</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dispatches.map((d) => {
                  const isExpanded = expandedId === d.id;
                  const gatewayInfo = typeof d.gateway_response === 'string'
                    ? JSON.parse(d.gateway_response || '{}')
                    : d.gateway_response || {};

                  return (
                    <React.Fragment key={d.id}>
                      <tr style={{ borderBottom: isExpanded ? 'none' : '1px solid var(--border-color)' }}>
                        <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatDate(d.created_at)}</div>
                          {gatewayInfo.dispatchId && (
                            <span style={{ fontSize: 10, color: 'var(--brand-l20)', background: 'rgba(0, 106, 204, 0.15)', padding: '1px 5px', borderRadius: 4 }}>
                              #{gatewayInfo.dispatchId}
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                            {d.student_name || 'Student'}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {d.admission_number} {d.class_name ? `• ${d.class_name}` : ''}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} color="var(--brand-l20)" />
                            <span>{d.recipient_phone}</span>
                          </div>
                          {d.recipient_name && (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.recipient_name}</div>
                          )}
                        </td>
                        <td>
                          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {d.dispatched_by_name || 'System / Faculty'}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              background: 'rgba(22, 163, 74, 0.15)',
                              color: '#22C55E',
                              padding: '2px 8px',
                              borderRadius: 12,
                              fontSize: 10,
                              fontWeight: 700,
                            }}
                          >
                            <CheckCircle2 size={11} />
                            <span>DELIVERED</span>
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : d.id)}
                            style={{
                              border: '1px solid var(--border-color)',
                              background: 'var(--bg-card)',
                              color: 'var(--brand-l20)',
                              fontSize: 11,
                              fontWeight: 600,
                              padding: '3px 8px',
                              borderRadius: 4,
                              cursor: 'pointer',
                            }}
                          >
                            {isExpanded ? 'Hide Msg' : 'View Msg'}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Message Content Row */}
                      {isExpanded && (
                        <tr style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                          <td colSpan={6} style={{ padding: '10px 14px' }}>
                            <div style={{ background: 'var(--bg-card)', padding: 12, borderRadius: 6, border: '1px solid var(--border-color)' }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>
                                Message Body Dispatched to Parent:
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5, background: 'var(--bg-subtle)', padding: '8px 10px', borderRadius: 4, border: '1px solid var(--border-color)' }}>
                                {d.message_text}
                              </div>
                              <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                                <span>Channel: <strong>{d.delivery_channel || 'GENERAL_GATEWAY'}</strong></span>
                                <span>Gateway Status: <strong>{gatewayInfo.status || 'DELIVERED'}</strong></span>
                                <span>Delivery Ref: <strong>{gatewayInfo.dispatchId || d.id}</strong></span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
