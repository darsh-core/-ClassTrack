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
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Total Dispatches</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{dispatches.length}</div>
          </div>
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: '#166534', fontWeight: 600 }}>Delivered to Gateway</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#15803d', marginTop: 2 }}>
              {dispatches.filter((d) => d.status === 'DISPATCHED' || d.status === 'DELIVERED').length}
            </div>
          </div>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px' }}>
            <div style={{ fontSize: 11, color: '#1e40af', fontWeight: 600 }}>Latest Activity</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#1d4ed8', marginTop: 4 }}>
              {dispatches[0] ? formatDate(dispatches[0].created_at) : 'None'}
            </div>
          </div>
        </div>

        {/* Dispatches List / Table */}
        {loading ? (
          <LoadingSpinner message="Loading sent SMS log..." />
        ) : dispatches.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: 10, border: '1px dashed #cbd5e1' }}>
            <MessageSquare size={32} color="#94a3b8" style={{ margin: '0 auto 10px', display: 'block' }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: '#334155' }}>No sent SMS dispatches found</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
              When you mark students absent and click &quot;Send Msg&quot;, all sent messages appear here.
            </div>
          </div>
        ) : (
          <div style={{ maxHeight: 420, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
            <table className="data-table" style={{ margin: 0, fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', position: 'sticky', top: 0, zIndex: 1 }}>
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
                      <tr style={{ borderBottom: isExpanded ? 'none' : '1px solid #f1f5f9' }}>
                        <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{formatDate(d.created_at)}</div>
                          {gatewayInfo.dispatchId && (
                            <span style={{ fontSize: 10, color: '#0284c7', background: '#e0f2fe', padding: '1px 5px', borderRadius: 4 }}>
                              #{gatewayInfo.dispatchId}
                            </span>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#1e293b' }}>
                            {d.student_name || 'Student'}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            {d.admission_number} {d.class_name ? `• ${d.class_name}` : ''}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} color="#0284c7" />
                            <span>{d.recipient_phone}</span>
                          </div>
                          {d.recipient_name && (
                            <div style={{ fontSize: 11, color: '#64748b' }}>{d.recipient_name}</div>
                          )}
                        </td>
                        <td>
                          <span style={{ fontSize: 11, color: '#334155', fontWeight: 600 }}>
                            {d.dispatched_by_name || 'System / Faculty'}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              background: '#dcfce7',
                              color: '#166534',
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
                              border: '1px solid #cbd5e1',
                              background: 'var(--bg-card)',
                              color: '#0284c7',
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
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                          <td colSpan={6} style={{ padding: '10px 14px' }}>
                            <div style={{ background: 'var(--bg-card)', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                                Message Body Dispatched to Parent:
                              </div>
                              <div style={{ fontSize: 12, color: '#0f172a', lineHeight: 1.5, background: '#f8fafc', padding: '8px 10px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                                {d.message_text}
                              </div>
                              <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: '#64748b' }}>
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
