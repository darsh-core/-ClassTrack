import React, { useEffect, useState, useCallback } from 'react';
import {
  FileSpreadsheet,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Users,
  BookOpen,
  Calendar,
  Award,
} from 'lucide-react';
import { api } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';

const REPORT_EXPORTS = [
  { key: 'complete', label: 'Complete Semester (6 Sheets)', primary: true },
  { key: 'daily_absentee', label: 'Daily Absentee' },
  { key: 'weekly_absentee', label: 'Weekly Absentee' },
  { key: 'monthly_absentee', label: 'Monthly Absentee' },
  { key: 'custom_absentee', label: 'Custom Date Range Absentee' },
  { key: 'subject_wise', label: 'Subject-wise' },
  { key: 'student_history', label: 'Student History' },
  { key: 'defaulters', label: 'Defaulters (<Threshold)' },
  { key: 'consolidated_sections', label: 'Consolidated III IT E/F/G' },
  { key: 'faculty_wise', label: 'Faculty-wise' },
];

const TABS = [
  { key: 'sections', label: 'Section Comparison' },
  { key: 'subjects', label: 'Subject Summary' },
  { key: 'overall', label: 'Overall Student Summary' },
  { key: 'matrix', label: 'Subject-wise Matrix' },
  { key: 'defaulters', label: 'Defaulters' },
  { key: 'calendar', label: 'Calendar & Sessions' },
  { key: 'faculty', label: 'Faculty-wise' },
];

export default function SemesterAttendanceAnalytics() {
  const [filters, setFilters] = useState({
    academicYearId: '',
    semester: '',
    startDate: '2026-11-30',
    endDate: '2027-04-28',
    department: 'IT',
    sectionId: '',
    studentId: '',
    subjectId: '',
    facultyId: '',
    dayOrder: '',
    periodNumber: '',
    status: '',
    threshold: '75',
  });

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingKey, setDownloadingKey] = useState('');
  const [activeTab, setActiveTab] = useState('sections');

  const fetchAnalytics = useCallback(async (overrideFilters) => {
    const active = overrideFilters || filters;
    try {
      setLoading(true);
      setError('');
      const cleanParams = Object.fromEntries(
        Object.entries(active).filter(([, v]) => v !== '' && v != null)
      );
      const res = await api.reports.getAttendanceAnalytics(cleanParams);
      setAnalytics(res.analytics || null);
    } catch (err) {
      setError(err.message || 'Failed to load semester attendance analytics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
  };

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    fetchAnalytics(filters);
  };

  const handleResetFilters = () => {
    const reset = {
      academicYearId: '',
      semester: '',
      startDate: '2026-11-30',
      endDate: '2027-04-28',
      department: 'IT',
      sectionId: '',
      studentId: '',
      subjectId: '',
      facultyId: '',
      dayOrder: '',
      periodNumber: '',
      status: '',
      threshold: '75',
    };
    setFilters(reset);
    fetchAnalytics(reset);
  };

  const handleDownloadExcel = async (reportType) => {
    try {
      setDownloadingKey(reportType);
      setError('');
      const cleanParams = Object.fromEntries(
        Object.entries({ ...filters, reportType }).filter(([, v]) => v !== '' && v != null)
      );
      await api.reports.downloadAttendanceExcel(cleanParams);
    } catch (err) {
      setError(err.message || `Failed to export ${reportType} Excel workbook.`);
    } finally {
      setDownloadingKey('');
    }
  };

  const kpis = analytics?.kpis || {
    overallAttendancePercentage: 0,
    totalScheduledSessions: 0,
    totalConductedSessions: 0,
    totalCancelledSessions: 0,
    totalUnmarkedSessions: 0,
    totalAbsences: 0,
    studentsBelowThreshold: 0,
    totalStudents: 0,
    threshold: Number(filters.threshold || 75),
  };

  const opts = analytics?.filterOptions || {
    sections: [],
    subjects: [],
    faculty: [],
    students: [],
    dayOrders: ['I', 'II', 'III', 'IV', 'V'],
    periods: [1, 2, 3, 4, 5, 6, 7],
    academicYears: [],
  };

  const discrepancies = analytics?.sourceDiscrepancies || [];

  return (
    <div style={{ marginBottom: 28 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileSpreadsheet size={20} color="#16A34A" />
            <span>Timetable-Based Semester Attendance Analytics & ExcelJS Workbooks</span>
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '4px 0 0' }}>
            SKCT Academic Calendar (30 Nov 2026 – 28 Apr 2027) • Combined conducted-session formula • Configurable {kpis.threshold}% eligibility threshold
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => fetchAnalytics(filters)}
          disabled={loading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <RefreshCw size={14} />
          <span>{loading ? 'Refreshing...' : 'Refresh Analytics'}</span>
        </button>
      </div>

      {/* Source Discrepancy Alert */}
      {discrepancies.length > 0 && (
        <div
          role="alert"
          style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: 10,
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            color: '#92400E',
            fontSize: 13,
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Source Timetable Discrepancy Flagged for Verification:</strong>{' '}
            {discrepancies.map((d, i) => (
              <span key={i}>
                {d.sectionName} Day Order {d.dayOrder} ({d.periods}, {d.subject}): {d.description}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 12 Filters Bar */}
      <form className="card" onSubmit={handleApplyFilters} style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
            <Filter size={15} />
            <span>Semester & Attendance Filters</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              Reset
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
              Apply Filters
            </button>
          </div>
        </div>
        <div
          className="card-body"
          style={{
            padding: '14px 16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
          }}
        >
          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Academic Year</label>
            <select
              className="form-control"
              value={filters.academicYearId}
              onChange={(e) => handleFilterChange('academicYearId', e.target.value)}
            >
              <option value="">All / Active</option>
              {opts.academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>{ay.year_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Semester</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. VI / Even"
              value={filters.semester}
              onChange={(e) => handleFilterChange('semester', e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Start Date</label>
            <input
              type="date"
              className="form-control"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>End Date</label>
            <input
              type="date"
              className="form-control"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Department</label>
            <input
              type="text"
              className="form-control"
              placeholder="IT"
              value={filters.department}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Section (E / F / G)</label>
            <select
              className="form-control"
              value={filters.sectionId}
              onChange={(e) => handleFilterChange('sectionId', e.target.value)}
            >
              <option value="">All Sections</option>
              {opts.sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.class_name ? `${s.class_name} - ${s.section_name}` : s.section_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Student</label>
            <select
              className="form-control"
              value={filters.studentId}
              onChange={(e) => handleFilterChange('studentId', e.target.value)}
            >
              <option value="">All Students</option>
              {opts.students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.roll_number || st.admission_number} - {st.first_name} {st.last_name || ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Subject</label>
            <select
              className="form-control"
              value={filters.subjectId}
              onChange={(e) => handleFilterChange('subjectId', e.target.value)}
            >
              <option value="">All Subjects</option>
              {opts.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subject_code ? `${sub.subject_code} - ${sub.subject_name}` : sub.subject_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Faculty</label>
            <select
              className="form-control"
              value={filters.facultyId}
              onChange={(e) => handleFilterChange('facultyId', e.target.value)}
            >
              <option value="">All Faculty</option>
              {opts.faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.first_name} {f.last_name || ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Day Order</label>
            <select
              className="form-control"
              value={filters.dayOrder}
              onChange={(e) => handleFilterChange('dayOrder', e.target.value)}
            >
              <option value="">All Day Orders</option>
              {opts.dayOrders.map((d) => (
                <option key={d} value={d}>Day Order {d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Period</label>
            <select
              className="form-control"
              value={filters.periodNumber}
              onChange={(e) => handleFilterChange('periodNumber', e.target.value)}
            >
              <option value="">All Periods</option>
              {opts.periods.map((p) => (
                <option key={p} value={p}>Period {p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Attendance Status</label>
            <select
              className="form-control"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
              <option value="LATE">Late</option>
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: 11 }}>Eligibility Threshold (%)</label>
            <input
              type="number"
              min="1"
              max="100"
              className="form-control"
              value={filters.threshold}
              onChange={(e) => handleFilterChange('threshold', e.target.value)}
            />
          </div>
        </div>
      </form>

      <ErrorMessage message={error} onRetry={() => fetchAnalytics(filters)} />

      {/* 10 ExcelJS Export Buttons */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ padding: '12px 16px' }}>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
            <Download size={15} color="#16A34A" />
            <span>ExcelJS (.xlsx) Report Exports</span>
          </div>
        </div>
        <div className="card-body" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {REPORT_EXPORTS.map((rep) => (
            <button
              key={rep.key}
              type="button"
              className={rep.primary ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              onClick={() => handleDownloadExcel(rep.key)}
              disabled={downloadingKey === rep.key}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <FileSpreadsheet size={14} />
              <span>{downloadingKey === rep.key ? 'Generating...' : rep.label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading && !analytics ? (
        <LoadingSpinner message="Computing timetable-based semester attendance analytics..." />
      ) : (
        <>
          {/* KPI Summary Grid */}
          <div className="stats-grid" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                <Award size={20} />
              </div>
              <div className="stat-value">{kpis.overallAttendancePercentage}%</div>
              <div className="stat-label">Overall Semester Attendance</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#ECFDF5', color: '#16A34A' }}>
                <Calendar size={20} />
              </div>
              <div className="stat-value">
                {kpis.totalConductedSessions} / {kpis.totalScheduledSessions}
              </div>
              <div className="stat-label">Conducted / Scheduled Sessions</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#FEF2F2', color: '#DC2626' }}>
                <Users size={20} />
              </div>
              <div className="stat-value">{kpis.totalAbsences}</div>
              <div className="stat-label">Total Absences</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#FFFBEB', color: '#D97706' }}>
                <AlertTriangle size={20} />
              </div>
              <div className="stat-value">
                {kpis.studentsBelowThreshold} / {kpis.totalStudents}
              </div>
              <div className="stat-label">Students Below {kpis.threshold}%</div>
            </div>
          </div>

          {/* Accessible Tablist */}
          <div className="card">
            <div
              role="tablist"
              aria-label="Semester Attendance Analytics Views"
              style={{
                display: 'flex',
                overflowX: 'auto',
                borderBottom: '1px solid var(--border-color)',
                padding: '0 12px',
                gap: 4,
              }}
            >
              {TABS.map((t) => {
                const selected = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(t.key)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderBottom: selected ? '3px solid #2563EB' : '3px solid transparent',
                      color: selected ? '#2563EB' : 'var(--text-muted)',
                      fontWeight: selected ? 700 : 500,
                      padding: '12px 14px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      fontSize: 13,
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              tabIndex={0}
              style={{ overflowX: 'auto', maxHeight: 520, padding: 0 }}
            >
              {activeTab === 'sections' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Section</th>
                      <th>Students</th>
                      <th>Scheduled</th>
                      <th>Conducted</th>
                      <th>Cancelled</th>
                      <th>Unmarked</th>
                      <th>Present Records</th>
                      <th>Absent Records</th>
                      <th>Section Attendance %</th>
                      <th>Below {kpis.threshold}%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.sectionComparison || []).map((row) => (
                      <tr key={row.sectionId}>
                        <td style={{ fontWeight: 700 }}>{row.sectionName}</td>
                        <td>{row.totalStudents}</td>
                        <td>{row.totalScheduledSessions}</td>
                        <td>{row.totalConductedSessions}</td>
                        <td>{row.totalCancelledSessions}</td>
                        <td>{row.totalUnmarkedSessions}</td>
                        <td style={{ color: '#16A34A', fontWeight: 600 }}>{row.totalPresentRecords}</td>
                        <td style={{ color: '#DC2626', fontWeight: 600 }}>{row.totalAbsentRecords}</td>
                        <td style={{ fontWeight: 700 }}>{row.attendancePercentage}%</td>
                        <td>{row.studentsBelowThreshold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'subjects' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subject Name</th>
                      <th>Code</th>
                      <th>Section</th>
                      <th>Scheduled</th>
                      <th>Conducted</th>
                      <th>Students</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Class Avg %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.subjectSummary || []).map((row, idx) => (
                      <tr key={`${row.sectionId}-${row.subjectId}-${idx}`}>
                        <td style={{ fontWeight: 600 }}>{row.subjectName}</td>
                        <td>{row.subjectCode}</td>
                        <td>{row.sectionName}</td>
                        <td>{row.totalScheduledSessions}</td>
                        <td>{row.totalConductedSessions}</td>
                        <td>{row.totalStudents}</td>
                        <td style={{ color: '#16A34A' }}>{row.totalPresentRecords}</td>
                        <td style={{ color: '#DC2626' }}>{row.totalAbsentRecords}</td>
                        <td style={{ fontWeight: 700 }}>{row.classAveragePercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'overall' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Register Number</th>
                      <th>Student Name</th>
                      <th>Section</th>
                      <th>Conducted</th>
                      <th>Attended</th>
                      <th>Absences</th>
                      <th>Overall %</th>
                      <th>Status</th>
                      <th>Classes Needed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.overallStudentSummary || []).map((row) => (
                      <tr key={row.studentId}>
                        <td style={{ fontFamily: 'monospace' }}>{row.registerNumber}</td>
                        <td style={{ fontWeight: 600 }}>{row.studentName}</td>
                        <td>{row.sectionName}</td>
                        <td>{row.totalConductedSessions}</td>
                        <td>{row.totalAttendedSessions}</td>
                        <td>{row.totalAbsences}</td>
                        <td style={{ fontWeight: 700 }}>{row.overallAttendancePercentage}%</td>
                        <td>
                          <span
                            className={`badge ${row.eligibilityStatus === 'Eligible' ? 'badge-success' : 'badge-danger'}`}
                          >
                            {row.eligibilityStatus}
                          </span>
                        </td>
                        <td>{row.requiredClasses}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'matrix' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Register Number</th>
                      <th>Student Name</th>
                      <th>Subject</th>
                      <th>Code</th>
                      <th>Conducted</th>
                      <th>Attended</th>
                      <th>Absent</th>
                      <th>%</th>
                      <th>Eligibility</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.subjectWiseAttendance || []).slice(0, 300).map((row, idx) => (
                      <tr key={`${row.studentId}-${row.subjectId}-${idx}`}>
                        <td style={{ fontFamily: 'monospace' }}>{row.registerNumber}</td>
                        <td>{row.studentName}</td>
                        <td>{row.subjectName}</td>
                        <td>{row.subjectCode}</td>
                        <td>{row.totalConductedSessions}</td>
                        <td>{row.attendedSessions}</td>
                        <td>{row.absentSessions}</td>
                        <td style={{ fontWeight: 700 }}>{row.attendancePercentage}%</td>
                        <td>
                          <span
                            className={`badge ${row.eligibilityStatus === 'Eligible' ? 'badge-success' : 'badge-danger'}`}
                          >
                            {row.eligibilityStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'defaulters' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Register Number</th>
                      <th>Student Name</th>
                      <th>Section</th>
                      <th>Subject</th>
                      <th>Conducted</th>
                      <th>Attended</th>
                      <th>Absent</th>
                      <th>%</th>
                      <th>Shortage %</th>
                      <th>Classes Needed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.defaulters || []).length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          <CheckCircle2 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                          No students currently below {kpis.threshold}% for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      (analytics?.defaulters || []).map((row, idx) => (
                        <tr key={`${row.studentId}-${row.subjectCode}-${idx}`}>
                          <td style={{ fontFamily: 'monospace' }}>{row.registerNumber}</td>
                          <td style={{ fontWeight: 600 }}>{row.studentName}</td>
                          <td>{row.sectionName}</td>
                          <td>{row.subject}</td>
                          <td>{row.totalConductedSessions}</td>
                          <td>{row.attendedSessions}</td>
                          <td>{row.absentSessions}</td>
                          <td style={{ color: '#DC2626', fontWeight: 700 }}>{row.attendancePercentage}%</td>
                          <td>{row.shortagePercentage}%</td>
                          <td style={{ fontWeight: 700 }}>{row.requiredClasses}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}

              {activeTab === 'calendar' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Weekday</th>
                      <th>Working Day</th>
                      <th>Day Order</th>
                      <th>Activity</th>
                      <th>Section</th>
                      <th>Scheduled</th>
                      <th>Conducted</th>
                      <th>Cancelled</th>
                      <th>Unmarked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.calendarSummaryRows || []).slice(0, 300).map((row, idx) => (
                      <tr key={`${row.date}-${row.sectionName}-${idx}`}>
                        <td style={{ fontFamily: 'monospace' }}>{row.date}</td>
                        <td>{row.weekday}</td>
                        <td>{row.workingDayCount}</td>
                        <td>{row.dayOrder}</td>
                        <td>{row.calendarActivity}</td>
                        <td>{row.sectionName}</td>
                        <td>{row.scheduledSessions}</td>
                        <td>{row.conductedSessions}</td>
                        <td>{row.cancelledSessions}</td>
                        <td>{row.unmarkedSessions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === 'faculty' && (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Faculty</th>
                      <th>Scheduled</th>
                      <th>Conducted</th>
                      <th>Cancelled</th>
                      <th>Present Records</th>
                      <th>Absent Records</th>
                      <th>Avg Attendance %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(analytics?.facultySummary || []).map((row, idx) => (
                      <tr key={`${row.facultyId || row.facultyName}-${idx}`}>
                        <td style={{ fontWeight: 600 }}>{row.facultyName}</td>
                        <td>{row.scheduledSessions}</td>
                        <td>{row.conductedSessions}</td>
                        <td>{row.cancelledSessions}</td>
                        <td style={{ color: '#16A34A' }}>{row.presentRecords}</td>
                        <td style={{ color: '#DC2626' }}>{row.absentRecords}</td>
                        <td style={{ fontWeight: 700 }}>{row.averageAttendancePercentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
