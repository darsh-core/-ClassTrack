import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  CalendarDays,
  Calendar as CalendarIcon,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  AlertCircle
} from 'lucide-react';

export default function AcademicCalendar() {
  const { user } = useAuth();
  const [calendarDays, setCalendarDays] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL | WORKING | HOLIDAY | EXAM
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function loadCalendar() {
      try {
        setLoading(true);
        setError('');
        const res = await api.calendar.get({ semester: 'EVEN' });
        if (res.success) {
          setCalendarDays(res.calendar || []);
          setSummary(res.summary || null);
        } else {
          setError(res.message || 'Failed to load academic calendar');
        }
      } catch (err) {
        console.error(err);
        setError(err.message || 'Unable to connect to academic calendar service.');
      } finally {
        setLoading(false);
      }
    }
    loadCalendar();
  }, []);

  const months = [
    { label: 'All Months', value: 'ALL' },
    ...Array.from(new Set(calendarDays.map((d) => String(d.calendar_date || '').slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m))))
      .sort()
      .map((ym) => {
        const [y, m] = ym.split('-');
        const dt = new Date(Number(y), Number(m) - 1, 1);
        return { label: dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), value: ym };
      }),
  ];

  const filteredDays = calendarDays.filter((day) => {
    // Month filter
    if (selectedMonth !== 'ALL' && !day.calendar_date.startsWith(selectedMonth)) {
      return false;
    }
    // Type filter
    if (typeFilter === 'WORKING' && !day.is_working_day) return false;
    if (typeFilter === 'HOLIDAY' && !day.is_holiday) return false;
    if (typeFilter === 'EXAM' && !day.is_exam_day) return false;

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchDate = day.calendar_date.toLowerCase().includes(q);
      const matchDay = day.day_name.toLowerCase().includes(q);
      const matchWd = (day.working_day_count || '').toLowerCase().includes(q);
      const matchOrder = (day.day_order || '').toLowerCase().includes(q);
      const matchAct = (day.activity || '').toLowerCase().includes(q);
      if (!matchDate && !matchDay && !matchWd && !matchOrder && !matchAct) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand-l20)' }}>
              <CalendarDays size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.3px' }}>
                Academic Calendar — Even Semester (2026 - 2027)
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '3px' }}>
                {user?.institute?.name || 'Sri Krishna College of Technology'} • 01-Dec-2026 to 30-Apr-2027
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ backgroundColor: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand-l20)', border: '1px solid rgba(37, 99, 235, 0.3)', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
            Even Semester 2026-27
          </span>
          <span style={{ backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', border: '1px solid rgba(22, 163, 74, 0.3)', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
            Autonomous Approved
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px 20px', borderRadius: '14px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Total Semester Days
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '6px' }}>
            {summary?.totalDays ?? calendarDays.length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Academic Calendar Window
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px 20px', borderRadius: '14px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Official Working Days
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#22C55E', marginTop: '6px' }}>
            {summary?.workingDays ?? calendarDays.filter(d => d.is_working_day).length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Day Orders I through V
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px 20px', borderRadius: '14px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Holidays & Suspensions
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#F59E0B', marginTop: '6px' }}>
            {summary?.holidays ?? calendarDays.filter(d => d.is_holiday).length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Festivals, Weekends & Recess
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px 20px', borderRadius: '14px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            End Semester Exams
          </div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#C084FC', marginTop: '6px' }}>
            {summary?.examDays ?? calendarDays.filter(d => d.is_exam_day).length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Practicals & Theory Exams
          </div>
        </div>
      </div>

      {/* Filter and Month Navigation Bar */}
      <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px', borderRadius: '14px', border: '1px solid var(--border-color)', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Month Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', marginRight: '6px' }}>
            Month:
          </span>
          {months.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setSelectedMonth(m.value)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: selectedMonth === m.value ? 'var(--brand-d20)' : 'var(--border-color)',
                backgroundColor: selectedMonth === m.value ? 'var(--btn-primary-bg)' : 'var(--bg-subtle)',
                color: selectedMonth === m.value ? '#FFFFFF' : 'var(--text-secondary)',
                fontWeight: '700',
                fontSize: '12.5px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Sub-Filters: Type Filter Tabs & Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'All Days' },
              { id: 'WORKING', label: 'Working Days' },
              { id: 'HOLIDAY', label: 'Holidays & Events' },
              { id: 'EXAM', label: 'Exams' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '700',
                  border: '1px solid',
                  borderColor: typeFilter === tab.id ? 'var(--brand-d20)' : 'var(--border-color)',
                  backgroundColor: typeFilter === tab.id ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-subtle)',
                  color: typeFilter === tab.id ? 'var(--brand-l20)' : 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: '240px' }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
            <input
              type="text"
              placeholder="Search date, activity, day order..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 10px 7px 32px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontSize: '12.5px',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                outline: 'none'
              }}
            />
          </div>
        </div>
      </div>

      {/* Calendar Data Table */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Clock size={32} className="spin" style={{ margin: '0 auto 12px' }} />
          <div>Loading institutional academic calendar...</div>
        </div>
      ) : error ? (
        <div style={{ padding: '24px', backgroundColor: 'var(--status-danger-bg)', borderRadius: '12px', border: '1px solid var(--status-danger-border)', color: 'var(--status-danger-text)' }}>
          {error}
        </div>
      ) : filteredDays.length === 0 ? (
        <div style={{ padding: '40px', backgroundColor: 'var(--bg-card)', borderRadius: '14px', textAlign: 'center', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
          No calendar events or working days match your selected criteria.
        </div>
      ) : (
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Date</th>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Day</th>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Working Day Count</th>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Day Order</th>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Activities & Milestones</th>
                <th style={{ padding: '12px 18px', fontWeight: '700' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredDays.map((d) => {
                const isHoliday = d.is_holiday;
                const isExam = d.is_exam_day;
                const isWorking = d.is_working_day;

                return (
                  <tr
                    key={d.calendar_date}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      backgroundColor: 'transparent',
                      transition: 'background-color 0.1s'
                    }}
                  >
                    {/* Date */}
                    <td style={{ padding: '12px 18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {d.calendar_date}
                    </td>

                    {/* Day */}
                    <td style={{ padding: '12px 18px', fontWeight: '600', color: d.day_name === 'Sun' ? '#EF4444' : 'var(--text-secondary)' }}>
                      {d.day_name}
                    </td>

                    {/* Working Day Count */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.working_day_count ? (
                        <span style={{ backgroundColor: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand-l20)', padding: '3px 9px', borderRadius: '6px', fontWeight: '700', fontSize: '12px' }}>
                          {d.working_day_count}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Day Order */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.day_order ? (
                        <span style={{ backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', padding: '3px 10px', borderRadius: '6px', fontWeight: '800', fontSize: '12px' }}>
                          Order {d.day_order}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Activities */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.activity ? (
                        <span
                          style={{
                            fontWeight: '700',
                            color: isExam ? '#C084FC' : isHoliday ? '#F59E0B' : 'var(--text-primary)',
                            fontSize: '13px'
                          }}
                        >
                          {d.activity === 'Holiday' && d.day_name === 'Sun' ? 'Sunday Holiday' : d.activity}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '12px 18px' }}>
                      {isExam ? (
                        <span style={{ backgroundColor: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          EXAMINATION
                        </span>
                      ) : isHoliday ? (
                        <span style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          HOLIDAY
                        </span>
                      ) : isWorking ? (
                        <span style={{ backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          IN SESSION
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Non-instructional</span>
                      )}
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
