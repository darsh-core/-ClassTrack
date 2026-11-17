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
    { label: 'Dec 2026', value: '2026-12' },
    { label: 'Jan 2027', value: '2027-01' },
    { label: 'Feb 2027', value: '2027-02' },
    { label: 'Mar 2027', value: '2027-03' },
    { label: 'Apr 2027', value: '2027-04' },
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
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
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
          <span style={{ backgroundColor: '#DBEAFE', color: '#1E40AF', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
            Even Semester 2026-27
          </span>
          <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' }}>
            Autonomous Approved
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ backgroundColor: '#FFFFFF', padding: '16px 20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Total Semester Days</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#0F172A', marginTop: '4px' }}>
            {summary?.total_days || calendarDays.length || 151}
          </div>
          <div style={{ fontSize: '11px', color: '#3B82F6', marginTop: '2px', fontWeight: '600' }}>Dec 01, 2026 – Apr 30, 2027</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '16px 20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Official Working Days</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#16A34A', marginTop: '4px' }}>
            {summary?.working_days || 84}
          </div>
          <div style={{ fontSize: '11px', color: '#16A34A', marginTop: '2px', fontWeight: '600' }}>Day Orders I through V</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '16px 20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Holidays & Suspensions</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#D97706', marginTop: '4px' }}>
            {summary?.holidays || 67}
          </div>
          <div style={{ fontSize: '11px', color: '#D97706', marginTop: '2px', fontWeight: '600' }}>Festivals, Weekends & Recess</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '16px 20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>End Semester Exams</div>
          <div style={{ fontSize: '26px', fontWeight: '800', color: '#9333EA', marginTop: '4px' }}>
            {summary?.exam_days || 4}
          </div>
          <div style={{ fontSize: '11px', color: '#9333EA', marginTop: '2px', fontWeight: '600' }}>Practicals & Theory Exams</div>
        </div>
      </div>

      {/* Control Bar: Months, Category Pills, Search */}
      <div style={{ backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '14px', border: '1px solid #E2E8F0', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Month Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748B', marginRight: '6px' }}>Month:</span>
          {months.map((m) => (
            <button
              key={m.value}
              onClick={() => setSelectedMonth(m.value)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: selectedMonth === m.value ? '700' : '600',
                cursor: 'pointer',
                backgroundColor: selectedMonth === m.value ? '#2563EB' : '#F1F5F9',
                color: selectedMonth === m.value ? '#FFFFFF' : '#475569',
                transition: 'all 0.15s ease'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Filter Tabs & Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: 'ALL', label: 'All Days' },
              { id: 'WORKING', label: 'Working Days' },
              { id: 'HOLIDAY', label: 'Holidays & Events' },
              { id: 'EXAM', label: 'Exams' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTypeFilter(tab.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid',
                  borderColor: typeFilter === tab.id ? '#2563EB' : '#E2E8F0',
                  backgroundColor: typeFilter === tab.id ? '#EFF6FF' : '#FFFFFF',
                  color: typeFilter === tab.id ? '#2563EB' : '#64748B',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: '260px' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search date, activity, day order..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 12px 7px 32px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>
      </div>

      {/* Calendar Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748B' }}>
          <Clock size={36} style={{ animation: 'spin 1.5s linear infinite', margin: '0 auto 12px', color: '#3B82F6' }} />
          <p style={{ fontWeight: '600', fontSize: '14px' }}>Loading academic calendar from database...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '24px', backgroundColor: '#FEF2F2', borderRadius: '12px', border: '1px solid #FCA5A5', color: '#991B1B' }}>
          <AlertCircle size={20} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          <strong>Error:</strong> {error}
        </div>
      ) : filteredDays.length === 0 ? (
        <div style={{ padding: '40px', backgroundColor: '#FFFFFF', borderRadius: '14px', textAlign: 'center', border: '1px solid #E2E8F0', color: '#64748B' }}>
          No calendar records matched your selected criteria.
        </div>
      ) : (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569' }}>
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

                let rowBg = '#FFFFFF';
                if (isExam) rowBg = '#FAF5FF';
                else if (isHoliday && d.activity && d.activity !== 'Holiday') rowBg = '#FFFBEB';
                else if (d.day_name === 'Sun') rowBg = '#F8FAFC';

                return (
                  <tr
                    key={d.calendar_date}
                    style={{
                      borderBottom: '1px solid #F1F5F9',
                      backgroundColor: rowBg,
                      transition: 'background-color 0.1s'
                    }}
                  >
                    {/* Date */}
                    <td style={{ padding: '12px 18px', fontWeight: '700', color: '#0F172A' }}>
                      {d.calendar_date}
                    </td>

                    {/* Day */}
                    <td style={{ padding: '12px 18px', fontWeight: '600', color: d.day_name === 'Sun' ? '#DC2626' : '#334155' }}>
                      {d.day_name}
                    </td>

                    {/* Working Day Count */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.working_day_count ? (
                        <span style={{ backgroundColor: '#DBEAFE', color: '#1E40AF', padding: '3px 9px', borderRadius: '6px', fontWeight: '700', fontSize: '12px' }}>
                          {d.working_day_count}
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>—</span>
                      )}
                    </td>

                    {/* Day Order */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.day_order ? (
                        <span style={{ backgroundColor: '#DCFCE7', color: '#15803D', padding: '3px 10px', borderRadius: '6px', fontWeight: '800', fontSize: '12px' }}>
                          Order {d.day_order}
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>—</span>
                      )}
                    </td>

                    {/* Activities */}
                    <td style={{ padding: '12px 18px' }}>
                      {d.activity ? (
                        <span
                          style={{
                            fontWeight: '700',
                            color: isExam ? '#7E22CE' : isHoliday ? '#B45309' : '#0F172A',
                            fontSize: '13px'
                          }}
                        >
                          {d.activity === 'Holiday' && d.day_name === 'Sun' ? 'Sunday Holiday' : d.activity}
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '12px 18px' }}>
                      {isExam ? (
                        <span style={{ backgroundColor: '#F3E8FF', color: '#7E22CE', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          EXAMINATION
                        </span>
                      ) : isHoliday ? (
                        <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          HOLIDAY
                        </span>
                      ) : isWorking ? (
                        <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                          IN SESSION
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: '12px' }}>Non-instructional</span>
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
