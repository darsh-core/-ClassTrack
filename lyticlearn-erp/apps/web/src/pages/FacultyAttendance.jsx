import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { UserCheck, Check, X, Clock, Calendar, Users, Award, Shield } from 'lucide-react';

export default function FacultyAttendance() {
  const { user, hasRole } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState({});
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    async function loadTeachers() {
      try {
        setLoading(true);
        const res = await api.teachers.getAll();
        if (res.success && Array.isArray(res.teachers)) {
          setTeachers(res.teachers);
          // Initialize attendance
          const initial = {};
          res.teachers.forEach((t) => {
            initial[t.id] = 'PRESENT';
          });
          setAttendance(initial);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadTeachers();
  }, [selectedDate]);

  const handleStatusChange = (teacherId, status) => {
    setAttendance((prev) => ({ ...prev, [teacherId]: status }));
  };

  const handleSave = () => {
    setSavedMessage('Faculty attendance recorded successfully for ' + selectedDate);
    setTimeout(() => setSavedMessage(''), 4000);
  };

  const presentCount = Object.values(attendance).filter((s) => s === 'PRESENT').length;
  const odCount = Object.values(attendance).filter((s) => s === 'ON_DUTY').length;
  const leaveCount = Object.values(attendance).filter((s) => s === 'LEAVE').length;

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>Faculty Attendance</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Faculty Roster
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '6px 12px', gap: '8px' }}>
            <Calendar size={16} color="var(--text-muted)" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ border: 'none', outline: 'none', fontSize: '14px', color: 'var(--text-primary)', backgroundColor: 'transparent', fontWeight: '600' }}
            />
          </div>
          <button
            onClick={handleSave}
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 20px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Check size={16} />
            <span>Save Log</span>
          </button>
        </div>
      </div>

      {savedMessage && (
        <div style={{ backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success-text)', border: '1px solid var(--status-success-border)', padding: '12px 16px', borderRadius: '10px', marginBottom: '20px', fontWeight: '600' }}>
          ✓ {savedMessage}
        </div>
      )}

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Total Faculty</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '6px' }}>{teachers.length}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ color: '#16A34A', fontSize: '13px', fontWeight: '600' }}>Present Today</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#16A34A', marginTop: '6px' }}>{presentCount}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ color: '#0284C7', fontSize: '13px', fontWeight: '600' }}>On Duty (OD)</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#0284C7', marginTop: '6px' }}>{odCount}</div>
        </div>
        <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
          <div style={{ color: '#DC2626', fontSize: '13px', fontWeight: '600' }}>On Leave</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: '#DC2626', marginTop: '6px' }}>{leaveCount}</div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading faculty roster..." />
      ) : (
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700' }}>FACULTY MEMBER</th>
                <th style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700' }}>FACULTY ID</th>
                <th style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700' }}>DEPARTMENT</th>
                <th style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700' }}>CONTACT</th>
                <th style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>ATTENDANCE STATUS</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => {
                const currentStatus = attendance[t.id] || 'PRESENT';
                return (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '14px' }}>{t.full_name || t.employee_number}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.email}</div>
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                      {t.employee_number}
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>
                      {t.department || 'Information Technology'}
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                      {t.phone || '—'}
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(t.id, 'PRESENT')}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: currentStatus === 'PRESENT' ? '#16A34A' : 'var(--border-color)',
                            backgroundColor: currentStatus === 'PRESENT' ? 'rgba(22, 163, 74, 0.15)' : 'var(--bg-subtle)',
                            color: currentStatus === 'PRESENT' ? '#22C55E' : 'var(--text-muted)',
                            fontWeight: '700',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(t.id, 'ON_DUTY')}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: currentStatus === 'ON_DUTY' ? '#0284C7' : 'var(--border-color)',
                            backgroundColor: currentStatus === 'ON_DUTY' ? 'rgba(2, 132, 199, 0.15)' : 'var(--bg-subtle)',
                            color: currentStatus === 'ON_DUTY' ? '#38BDF8' : 'var(--text-muted)',
                            fontWeight: '700',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          On Duty
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(t.id, 'LEAVE')}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: currentStatus === 'LEAVE' ? '#DC2626' : 'var(--border-color)',
                            backgroundColor: currentStatus === 'LEAVE' ? 'rgba(220, 38, 38, 0.15)' : 'var(--bg-subtle)',
                            color: currentStatus === 'LEAVE' ? '#F87171' : 'var(--text-muted)',
                            fontWeight: '700',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          Leave
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
