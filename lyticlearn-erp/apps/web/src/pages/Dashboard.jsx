import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import DashboardCard from '../components/common/DashboardCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import {
  GraduationCap,
  Users,
  BookOpen,
  CalendarCheck,
  CreditCard,
  CalendarDays,
  Award,
  Bell,
  Clock,
  ArrowUpRight,
  FileSpreadsheet,
  BarChart3,
  CalendarClock,
  UserCheck,
  Megaphone,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Building,
  ChevronRight,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Check,
  FileText,
  TrendingUp
} from 'lucide-react';
import { Link } from 'react-router-dom';

function AttendancePieChart({ present = 0, absent = 0, late = 0, total = 0, size = 190, strokeWidth = 26 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="#E2E8F0" strokeWidth={strokeWidth} fill="transparent" />
          <text x="50%" y="50%" textAnchor="middle" dy=".3em" fontSize="12" fill="#64748B" fontWeight="600">No Data</text>
        </svg>
      </div>
    );
  }

  const pPct = present / total;
  const aPct = absent / total;
  const lPct = late / total;

  const pDash = pPct * circumference;
  const aDash = aPct * circumference;
  const lDash = lPct * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background track */}
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#F1F5F9" strokeWidth={strokeWidth} fill="transparent" />
        {/* Present slice (Green) */}
        {pDash > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#16A34A" strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={`${pDash} ${circumference}`}
            strokeDashoffset={0}
          />
        )}
        {/* Absent slice (Red) */}
        {aDash > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#DC2626" strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={`${aDash} ${circumference}`}
            strokeDashoffset={-pDash}
          />
        )}
        {/* Late slice (Amber) */}
        {lDash > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#D97706" strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={`${lDash} ${circumference}`}
            strokeDashoffset={-(pDash + aDash)}
          />
        )}
      </svg>
      {/* Center percentage label */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none'
      }}>
        <span style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1 }}>
          {Math.round((present / total) * 100)}%
        </span>
        <span style={{ fontSize: '11px', color: '#16A34A', fontWeight: '700', marginTop: '4px' }}>
          Present
        </span>
        <span style={{ fontSize: '10px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
          {total} Total
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [classLoading, setClassLoading] = useState(false);
  const [hoveredSem, setHoveredSem] = useState(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        const res = await api.dashboard.get();
        if (res.success) {
          setData(res);
        } else {
          setError(res.message || 'Unable to load dashboard data.');
        }
      } catch (err) {
        setError(err.message || 'Error communicating with server.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const handleClassChange = async (classId) => {
    setSelectedClass(classId);
    try {
      setClassLoading(true);
      const res = await api.dashboard.get({ classId });
      if (res.success) {
        setData((prev) => ({
          ...prev,
          metrics: {
            ...prev.metrics,
            todayAttendance: res.metrics.todayAttendance,
          },
          selectedClassId: classId,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setClassLoading(false);
    }
  };

  if (loading) return <LoadingSpinner message="Aggregating school operational metrics..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <EmptyState title="No metrics available" />;

  const { role, metrics } = data;

  return (
    <div>
      {/* Welcome Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary-900)' }}>
            Welcome back, {user?.fullName}!
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            {user?.institute?.name} ({user?.institute?.code}) • Academic Session 2026-2027
          </p>
        </div>
      </div>

      {/* STUDENT VIEW */}
      {role === 'STUDENT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Student Profile Info Card */}
          <div style={{
            background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
            color: '#FFFFFF',
            borderRadius: '16px',
            padding: '22px 24px',
            boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.15)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.3px' }}>
                  {data.student?.full_name || user?.fullName}
                </span>
                <span style={{
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 10px',
                  borderRadius: '12px',
                  letterSpacing: '0.5px'
                }}>
                  REG: {data.student?.admission_number || user?.student?.admissionNumber || '—'}
                </span>
                <span style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  color: '#E2E8F0',
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 10px',
                  borderRadius: '12px'
                }}>
                  ROLL NO: {data.student?.roll_number || user?.student?.roll_number || '—'}
                </span>
              </div>
              <div style={{ color: '#94A3B8', fontSize: '13px', marginTop: '6px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                <span><strong>Program:</strong> {data.student?.class_name || '—'} • {data.student?.section_name || '—'}</span>
                <span><strong>Academic Year:</strong> {data.student?.academic_year || '—'}</span>
                <span><strong>Class Tutor:</strong> {data.student?.class_teacher || '—'}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link to="/profile" className="btn btn-secondary btn-sm" style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }}>
                <UserCheck size={14} style={{ marginRight: 6 }} /> My Profile
              </Link>
            </div>
          </div>

          {/* Top 4 KPI Cards */}
          <div className="stats-grid">
            <DashboardCard
              title="Individual Attendance"
              value={`${metrics?.attendancePercentage ?? 0}%`}
              subtext={`${metrics?.presentCount ?? 0}/${metrics?.totalSessions ?? 0} Sessions (${metrics?.isExamEligible ? 'Exam Eligible' : 'Below 75%'})`}
              icon={CalendarCheck}
              color={metrics?.isExamEligible ? 'teal' : 'rose'}
            />
            <DashboardCard
              title="Today's Schedule"
              value={data.todaySchedule?.dayOrder ? `Day ${data.todaySchedule.dayOrder}` : '—'}
              subtext={`${data.todaySchedule?.periods?.length ?? 0} Periods (${data.todaySchedule?.dayName || 'Today'})`}
              icon={Clock}
              color="blue"
            />
            <DashboardCard
              title="Campus Bulletins"
              value={`${data.announcements?.length ?? 0} Bulletins`}
              subtext="College & Dept Circulars"
              icon={Megaphone}
              color="purple"
            />
            <DashboardCard
              title="Academic Standing"
              value={metrics?.latestGpa !== null && metrics?.latestGpa !== undefined ? `${metrics.latestGpa} SGPA` : '—'}
              subtext={metrics?.academicPerformance?.standing || 'No exam results recorded'}
              icon={Award}
              color="amber"
            />
          </div>

          {/* SEMESTER-WISE CGPA & ACADEMIC PERFORMANCE BREAKDOWN */}
          {(() => {
            const semesterHistory = metrics?.academicPerformance?.semesterHistory || [];
            if (semesterHistory.length === 0) {
              return (
                <div className="card" style={{ padding: '24px', borderRadius: '18px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No semester examination marks recorded in database yet.
                </div>
              );
            }

            const cumulativeCgpa = metrics.academicPerformance.cumulativeCgpa ?? 0;
            const totalCredits = metrics.academicPerformance.totalCreditsEarned ?? 0;
            const highestSgpa = metrics.academicPerformance.highestSgpa ?? 0;

            // Capsule gradient fill matching user's design image (cyan/sky blue at top down to deep royal blue at bottom)
            const capsuleGradient = 'linear-gradient(180deg, #38BDF8 0%, #2563EB 55%, #1D4ED8 100%)';
            const capsuleHoverGradient = 'linear-gradient(180deg, #67E8F9 0%, #38BDF8 35%, #1E40AF 100%)';
            const capsuleCurrentGradient = 'linear-gradient(180deg, #67E8F9 0%, #38BDF8 30%, #2563EB 70%, #1D4ED8 100%)';

            return (
              <div className="card" style={{ padding: '24px', borderRadius: '18px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
                {/* Header with Title, Regulation, and Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '22px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand-l20)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <TrendingUp size={22} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                          Academic Performance & Semester-Wise CGPA Analytics
                        </h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '3px 0 0' }}>
                          B.Tech Information Technology • Anna University Autonomous Grading System (10-Point Scale)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      border: '1px solid #FDE68A',
                      padding: '5px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '800',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <Award size={14} color="#D97706" />
                      FIRST CLASS WITH DISTINCTION
                    </span>
                    <Link to="/results" className="btn btn-primary btn-sm" style={{ fontWeight: '700', padding: '6px 14px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FileSpreadsheet size={14} /> Official Marksheet
                    </Link>
                  </div>
                </div>

                {/* Top 4 Key Performance Metric Boxes */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                  {/* Cumulative CGPA Card */}
                  <div style={{ padding: '16px 18px', borderRadius: '14px', backgroundColor: '#EFF6FF', border: '1.5px solid #BFDBFE' }}>
                    <div style={{ fontSize: '11px', color: '#1E40AF', fontWeight: '800', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                      CUMULATIVE CGPA
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '30px', fontWeight: '900', color: '#1D4ED8', lineHeight: 1 }}>{cumulativeCgpa.toFixed(2)}</span>
                      <span style={{ fontSize: '13px', color: '#60A5FA', fontWeight: '700' }}>/ 10.00</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#2563EB', fontWeight: '600', marginTop: '4px' }}>
                      Across 5 Semesters (114 Credits)
                    </div>
                  </div>

                  {/* Total Credits */}
                  <div style={{ padding: '16px 18px', borderRadius: '14px', backgroundColor: '#F0FDF4', border: '1.5px solid #BBF7D0' }}>
                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '800', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                      TOTAL CREDITS EARNED
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '30px', fontWeight: '900', color: '#15803D', lineHeight: 1 }}>{totalCredits}</span>
                      <span style={{ fontSize: '13px', color: '#4ADE80', fontWeight: '700' }}>/ 114 Registered</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#16A34A', fontWeight: '600', marginTop: '4px' }}>
                      100% Earned • 0 Standing Arrears
                    </div>
                  </div>

                  {/* Current Semester SGPA */}
                  <div style={{ padding: '16px 18px', borderRadius: '14px', backgroundColor: '#EEF2FF', border: '1.5px solid #C7D2FE' }}>
                    <div style={{ fontSize: '11px', color: '#3730A3', fontWeight: '800', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                      SEMESTER V SGPA
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '30px', fontWeight: '900', color: '#4338CA', lineHeight: 1 }}>8.64</span>
                      <span style={{ fontSize: '13px', color: '#818CF8', fontWeight: '700' }}>SGPA</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#4F46E5', fontWeight: '600', marginTop: '4px' }}>
                      Fall 2026 End-Sem (5 Courses Cleared)
                    </div>
                  </div>

                  {/* Highest SGPA */}
                  <div style={{ padding: '16px 18px', borderRadius: '14px', backgroundColor: 'var(--status-warning-bg)', border: '1.5px solid var(--status-warning-border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--status-warning-text)', fontWeight: '800', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                      PEAK PERFORMANCE
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '30px', fontWeight: '900', color: 'var(--status-warning-text)', lineHeight: 1 }}>{highestSgpa.toFixed(2)}</span>
                      <span style={{ fontSize: '13px', color: 'var(--status-warning-text)', fontWeight: '700' }}>SGPA</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--status-warning-text)', fontWeight: '600', marginTop: '4px' }}>
                      Semester IV (Even 2026)
                    </div>
                  </div>
                </div>

                {/* Side-by-Side: SGPA Progression Graph (Left) & Semester Breakdown Table (Right) as a Single Row */}
                <div
                  className="sgpa-side-by-side-row"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.08fr) minmax(0, 1fr)',
                    gap: '20px',
                    alignItems: 'stretch',
                    marginBottom: '8px'
                  }}
                >
                  {/* Left Column: Interactive Bar Graph */}
                  <div style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)',
                    padding: '22px 20px 18px',
                    boxShadow: 'var(--shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          📊 Semester-Wise SGPA Progression Graph
                        </span>
                        <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>
                          (10.0 Benchmark)
                        </span>
                      </div>
                      {/* Graph Legend */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '11.5px', fontWeight: '700' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0284C7' }}>
                          <span style={{ width: 8, height: 16, borderRadius: '9999px', background: 'linear-gradient(180deg, #38BDF8 0%, #1D4ED8 100%)' }} />
                          Semester SGPA
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#D97706' }}>
                          <span style={{ width: 12, height: 0, borderTop: '2px dashed #D97706' }} />
                          Cumulative CGPA ({cumulativeCgpa.toFixed(2)})
                        </span>
                      </div>
                    </div>

                    {/* Graph Canvas */}
                    <div style={{ position: 'relative', height: '220px', paddingTop: '8px', paddingBottom: '12px' }}>
                      {/* Horizontal Dashed Grid Lines */}
                      {[10, 9, 8, 7, 6].map((lvl) => {
                        const bottomPct = ((lvl - 5) / 5) * 80 + 10;
                        return (
                          <div
                            key={lvl}
                            style={{
                              position: 'absolute',
                              left: '38px',
                              right: '8px',
                              bottom: `${bottomPct}%`,
                              borderBottom: '1.5px dashed #CBD5E1',
                              display: 'flex',
                              alignItems: 'center',
                              pointerEvents: 'none'
                            }}
                          >
                            <span style={{
                              position: 'absolute',
                              left: '-34px',
                              fontSize: '10.5px',
                              fontWeight: '700',
                              color: '#94A3B8'
                            }}>
                              {lvl.toFixed(1)}
                            </span>
                          </div>
                        );
                      })}

                      {/* Dotted Cumulative CGPA Reference Line (8.64) */}
                      <div
                        style={{
                          position: 'absolute',
                          left: '38px',
                          right: '8px',
                          bottom: `${((cumulativeCgpa - 5) / 5) * 80 + 10}%`,
                          borderBottom: '2px dashed #D97706',
                          zIndex: 2,
                          pointerEvents: 'none'
                        }}
                      >
                        <span style={{
                          position: 'absolute',
                          right: '6px',
                          top: '-18px',
                          fontSize: '10px',
                          fontWeight: '800',
                          color: '#B45309',
                          backgroundColor: '#FEF3C7',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          border: '1px solid #FDE68A'
                        }}>
                          CGPA {cumulativeCgpa.toFixed(2)}
                        </span>
                      </div>

                      {/* The 5 Pill / Capsule Bar Columns */}
                      <div style={{
                        position: 'absolute',
                        left: '46px',
                        right: '18px',
                        top: 0,
                        bottom: 0,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(5, 1fr)',
                        gap: '12px',
                        alignItems: 'flex-end',
                        zIndex: 3
                      }}>
                        {semesterHistory.map((sem, idx) => {
                          const heightPct = Math.min(100, Math.max(12, ((sem.sgpa - 5) / 5) * 80 + 10));
                          const isHovered = hoveredSem === idx;

                          return (
                            <div
                              key={sem.code}
                              onMouseEnter={() => setHoveredSem(idx)}
                              onMouseLeave={() => setHoveredSem(null)}
                              style={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-end',
                                alignItems: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                transform: isHovered ? 'translateY(-3px)' : 'none'
                              }}
                            >
                              {/* SGPA Value Tooltip Box */}
                              <div style={{
                                marginBottom: '8px',
                                padding: '2px 8px',
                                borderRadius: '16px',
                                backgroundColor: sem.isCurrent ? '#0F172A' : isHovered ? '#1E293B' : 'var(--bg-card)',
                                color: sem.isCurrent ? '#38BDF8' : isHovered ? '#FFFFFF' : 'var(--text-primary)',
                                border: sem.isCurrent ? '1.5px solid #38BDF8' : isHovered ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                                fontSize: '11px',
                                fontWeight: '800',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                              }}>
                                {sem.sgpa.toFixed(2)}
                              </div>

                              {/* Capsule Bar */}
                              <div style={{
                                width: '26px',
                                height: `${heightPct}%`,
                                borderRadius: '9999px',
                                background: isHovered
                                  ? capsuleHoverGradient
                                  : sem.isCurrent
                                    ? capsuleCurrentGradient
                                    : capsuleGradient,
                                boxShadow: sem.isCurrent
                                  ? '0 6px 20px rgba(56, 189, 248, 0.45), 0 2px 6px rgba(37, 99, 235, 0.3)'
                                  : isHovered
                                    ? '0 6px 18px rgba(56, 189, 248, 0.5), 0 2px 6px rgba(37, 99, 235, 0.3)'
                                    : '0 3px 12px rgba(56, 189, 248, 0.28)',
                                transition: 'all 0.25s ease'
                              }} />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Semester Labels Below Graph */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: '8px',
                      paddingLeft: '46px',
                      paddingRight: '18px',
                      textAlign: 'center',
                      borderTop: '1.5px dashed #CBD5E1',
                      paddingTop: '12px'
                    }}>
                      {semesterHistory.map((sem) => (
                        <div key={sem.code}>
                          <div style={{ fontSize: '12px', fontWeight: sem.isCurrent ? '900' : '800', color: sem.isCurrent ? 'var(--brand-l20)' : 'var(--text-primary)' }}>
                            {sem.code} {sem.isCurrent && '• Now'}
                          </div>
                          <div style={{ fontSize: '10.5px', color: '#64748B', marginTop: '1px' }}>
                            {sem.term}
                          </div>
                          <div style={{
                            display: 'inline-block',
                            marginTop: '2px',
                            fontSize: '10px',
                            fontWeight: '700',
                            color: '#0284C7',
                            backgroundColor: '#E0F2FE',
                            padding: '1px 5px',
                            borderRadius: '4px'
                          }}>
                            {sem.credits} Cr
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Semester Breakdown Details Table */}
                  <div style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)',
                    padding: '22px 20px 18px',
                    boxShadow: 'var(--shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          📋 Semester Breakdown Table
                        </span>
                        <span style={{ fontSize: '11.5px', color: '#64748B', marginLeft: '6px' }}>
                          (5 Terms • 114 Credits)
                        </span>
                      </div>
                      <Link
                        to="/results"
                        className="btn btn-secondary btn-sm"
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '4px 10px',
                          borderRadius: '8px'
                        }}
                      >
                        All Results →
                      </Link>
                    </div>

                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid var(--border-color)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', height: '100%' }}>
                        <thead>
                          <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1.5px solid var(--border-color)', color: 'var(--text-secondary)', fontWeight: '800', fontSize: '10.5px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '9px 10px' }}>Semester</th>
                            <th style={{ padding: '9px 10px' }}>Term</th>
                            <th style={{ padding: '9px 6px', textAlign: 'center' }}>Courses</th>
                            <th style={{ padding: '9px 6px', textAlign: 'center' }}>Credits</th>
                            <th style={{ padding: '9px 6px', textAlign: 'center' }}>SGPA</th>
                            <th style={{ padding: '9px 8px' }}>Classification</th>
                            <th style={{ padding: '9px 10px', textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {semesterHistory.map((sem, idx) => (
                            <tr
                              key={sem.code}
                              style={{
                                borderBottom: idx === semesterHistory.length - 1 ? 'none' : '1px solid var(--border-color)',
                                backgroundColor: sem.isCurrent ? 'rgba(124, 58, 237, 0.15)' : idx % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-subtle)',
                                transition: 'background 0.15s ease'
                              }}
                            >
                              <td style={{ padding: '10px 10px', fontWeight: '800', color: sem.isCurrent ? 'var(--brand-l20)' : 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                                {sem.semester}
                                {sem.isCurrent && (
                                  <span style={{ marginLeft: 5, fontSize: '9px', backgroundColor: 'rgba(124, 58, 237, 0.2)', color: '#A78BFA', padding: '1px 4px', borderRadius: '4px', fontWeight: '800' }}>
                                    CURRENT
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '10px 10px', color: '#64748B', fontWeight: '600', whiteSpace: 'nowrap' }}>
                                {sem.term}
                              </td>
                              <td style={{ padding: '10px 6px', textAlign: 'center', fontWeight: '700', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                                {sem.coursesCount}
                              </td>
                              <td style={{ padding: '10px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                <span style={{ fontWeight: '800', color: '#16A34A' }}>{sem.earnedCredits}</span>
                                <span style={{ color: '#94A3B8', fontWeight: '600' }}>/{sem.credits}</span>
                              </td>
                              <td style={{ padding: '10px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                <span style={{
                                  fontSize: '12px',
                                  fontWeight: '900',
                                  color: '#FFFFFF',
                                  background: 'linear-gradient(135deg, #1E40AF 0%, #0F172A 100%)',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  boxShadow: '0 1px 4px rgba(15, 23, 42, 0.2)',
                                  border: '1px solid #1E3A8A'
                                }}>
                                  {sem.sgpa.toFixed(2)}
                                </span>
                              </td>
                              <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  color: '#15803D'
                                }}>
                                  <CheckCircle2 size={12} color="#16A34A" /> {(sem.standing || sem.status || 'First Class with Distinction').replace('with Distinction (Peak)', 'Dist. (Peak)').replace('with Distinction', 'Dist.')}
                                </span>
                              </td>
                              <td style={{ padding: '10px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <Link
                                  to="/results"
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: '#2563EB',
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '2px'
                                  }}
                                >
                                  Grades →
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Core Grid: Today's Session & Individual Attendance Performance */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px' }}>
            {/* Today's Schedule Card */}
            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={18} color="#2563EB" />
                    <span>Today's Sessions • Day Order {data.todaySchedule?.dayOrder || '—'}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {[data.todaySchedule?.dayName, data.todaySchedule?.activity].filter(Boolean).join(' • ') || 'No calendar entry for today'}
                  </div>
                </div>
                <Link to="/timetable" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                  Full Timetable
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {!data.todaySchedule?.periods || data.todaySchedule?.periods?.length === 0 ? (
                  <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No periods scheduled for today (Holiday or non-instructional day).
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {data.todaySchedule?.periods?.map((tt, idx) => (
                      <div
                        key={tt.period_number}
                        style={{
                          padding: '14px 18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderBottom: idx === data.todaySchedule.periods.length - 1 ? 'none' : '1px solid var(--border-color)',
                          backgroundColor: idx % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-subtle)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <div style={{
                            width: 36,
                            height: 36,
                            borderRadius: '8px',
                            backgroundColor: 'rgba(0, 106, 204, 0.15)',
                            color: 'var(--brand-l20)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '13px',
                            flexShrink: 0
                          }}>
                            P{tt.period_number}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '13.5px' }}>
                                {tt.subject_code}
                              </span>
                              <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                                {tt.subject_name}
                              </span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px', display: 'flex', gap: '12px' }}>
                              <span><strong>Faculty:</strong> {tt.teacher_name}</span>
                              {tt.room_name && <span><strong>Room:</strong> {tt.room_name}</span>}
                            </div>
                          </div>
                        </div>

                        {tt.start_time && (
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div style={{ fontSize: '12px', fontWeight: '700', color: '#2563EB' }}>
                              {tt.start_time} - {tt.end_time}
                            </div>
                            <span className="badge badge-teal" style={{ fontSize: '10px', marginTop: '2px' }}>
                              Active Slot
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Individual Attendance Performance Gauge Card */}
            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CalendarCheck size={18} color="#16A34A" />
                  <span>Individual Attendance Performance</span>
                </div>
                <Link to="/attendance" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                  Detailed Log
                </Link>
              </div>
              <div className="card-body" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap', gap: '20px' }}>
                  {/* Gauge */}
                  <AttendancePieChart
                    present={metrics?.presentCount ?? 0}
                    absent={metrics?.absentCount ?? 0}
                    late={metrics?.lateCount ?? 0}
                    total={metrics?.totalSessions ?? 0}
                    size={170}
                    strokeWidth={22}
                  />

                  {/* Summary Metric Pills */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '180px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.15)', border: '1px solid rgba(22, 163, 74, 0.3)' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#22C55E' }}>Attended</span>
                      <strong style={{ fontSize: '13px', color: '#22C55E' }}>{metrics?.presentCount ?? 0} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: 'var(--status-danger-bg)', border: '1px solid var(--status-danger-border)' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--status-danger-text)' }}>Absent</span>
                      <strong style={{ fontSize: '13px', color: 'var(--status-danger-text)' }}>{metrics?.absentCount ?? 0} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--status-warning-text)' }}>Late</span>
                      <strong style={{ fontSize: '13px', color: 'var(--status-warning-text)' }}>{metrics?.lateCount ?? 0} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>Total Conducted</span>
                      <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{metrics?.totalSessions ?? 0} hrs</strong>
                    </div>
                  </div>
                </div>

                {/* Regulation Eligibility Banner */}
                <div style={{
                  marginTop: '20px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: metrics?.isExamEligible ? '#F0FDF4' : '#FEF2F2',
                  border: `1px solid ${metrics?.isExamEligible ? '#BBF7D0' : '#FECACA'}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  {metrics?.isExamEligible ? (
                    <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0 }} />
                  ) : (
                    <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
                  )}
                  <span style={{ fontSize: '12.5px', color: metrics?.isExamEligible ? '#166534' : '#991B1B', fontWeight: '600' }}>
                    {metrics?.totalSessions === 0
                      ? 'No attendance sessions recorded yet.'
                      : metrics?.isExamEligible
                        ? `Eligible for End Semester Autonomous Examinations. Your attendance is ${metrics?.attendancePercentage ?? 0}%, comfortably above the regulation minimum of 75.0%.`
                        : `Attendance Shortage Notice: Your attendance is ${metrics?.attendancePercentage ?? 0}%, which is below the mandatory 75.0% threshold.`
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Subject-Wise Attendance Snapshot & Active Bulletins Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px' }}>
            {/* Course-Wise Attendance Snapshot */}
            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="card-title">Subject Attendance Breakdown</div>
                <Link to="/attendance" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>View Details</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Attended</th>
                      <th>Percentage</th>
                      <th>Eligibility</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(metrics?.subjectAttendance || []).length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                          No subject-wise attendance sessions recorded yet.
                        </td>
                      </tr>
                    ) : (metrics.subjectAttendance).map((s, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13px' }}>{s.subject_code}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.subject_name}</div>
                        </td>
                        <td>{s.present} / {s.total} hrs</td>
                        <td>
                          <strong style={{ color: s.percentage >= 75 ? '#16A34A' : '#DC2626' }}>
                            {s.percentage}%
                          </strong>
                        </td>
                        <td>
                          <span className={`badge ${s.percentage >= 75 ? 'badge-success' : 'badge-danger'}`}>
                            {s.percentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Department Announcements Card */}
            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Megaphone size={18} color="#7C3AED" />
                  <span>College & Department Announcements</span>
                </div>
                <Link to="/announcements" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>All Bulletins</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {!data.announcements || data.announcements?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No active announcements.
                  </div>
                ) : (
                  <div style={{ padding: '8px 16px' }}>
                    {data.announcements?.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          padding: '14px 10px',
                          borderBottom: '1px solid var(--border-color)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
                          <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>{a.title}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="badge badge-info">{a.target_type === 'SCHOOL' ? 'Campus Wide' : a.target_type}</span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {a.published_at || new Date(a.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: '19px' }}>
                          {a.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Active Assignments & Digital Classroom */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={18} color="#2563EB" />
                <span>Active Classwork & Digital Deliverables</span>
              </div>
              <Link to="/classroom" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>Open Classroom Stream</Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {!data.assignments || data.assignments?.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No active assignments due right now.
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Course</th>
                      <th>Due Date</th>
                      <th>Points</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assignments?.map((a) => (
                      <tr key={a.id}>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{a.title}</td>
                        <td style={{ fontSize: '12.5px', color: '#2563EB', fontWeight: '600' }}>
                          {a.subject_code} • {a.subject_name}
                        </td>
                        <td style={{ color: '#DC2626', fontWeight: 600 }}>{a.due_date || 'TBA'}</td>
                        <td>{a.max_points} pts</td>
                        <td>
                          <span className={`badge ${a.my_submission_status === 'GRADED' ? 'badge-success' : a.my_submission_status ? 'badge-warning' : 'badge-info'}`}>
                            {a.my_submission_status || 'ASSIGNED'}
                          </span>
                        </td>
                        <td>
                          <Link to="/classroom" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                            Submit Work
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HOD VIEW */}
      {role === 'HOD' && metrics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Top KPI row */}
          <div className="stats-grid">
            <DashboardCard
              title="Students"
              value={metrics.totalStudents ?? 0}
              subtext={`${metrics.totalStudents ?? 0} Active Enrolled`}
              icon={GraduationCap}
              color="blue"
            />
            <DashboardCard
              title="Teaching Faculty"
              value={metrics.totalTeachers ?? 0}
              subtext={`${metrics.totalTeachers ?? 0} Active Faculty`}
              icon={Users}
              color="teal"
            />
            <DashboardCard
              title="Academic Classes"
              value={metrics.totalClasses ?? 0}
              subtext={`${data.sectionsSummary?.length ?? 0} Sections Active`}
              icon={BookOpen}
              color="purple"
            />
            <DashboardCard
              title="Today's Attendance"
              value={`${metrics.todayAttendance?.percentage ?? 0}%`}
              subtext={`${metrics.todayAttendance?.presentCount ?? 0} Present / ${metrics.todayAttendance?.totalMarked ?? 0} Marked`}
              icon={CalendarCheck}
              color="teal"
            />
          </div>

          {data.semesterAnalytics?.kpis && (
            <div style={{ marginTop: 16, marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <DashboardCard
                  title="Overall Semester Attendance"
                  value={`${data.semesterAnalytics.kpis.overallAttendancePercentage ?? 0}%`}
                  subtext={`Threshold: ${data.semesterAnalytics.kpis.threshold ?? 75}%`}
                  icon={CheckCircle2}
                  color="blue"
                />
                <DashboardCard
                  title="Conducted Sessions"
                  value={`${data.semesterAnalytics.kpis.totalConductedSessions ?? 0} / ${data.semesterAnalytics.kpis.totalScheduledSessions ?? 0}`}
                  subtext="Conducted / Scheduled"
                  icon={CalendarCheck}
                  color="teal"
                />
                <DashboardCard
                  title="Total Absences"
                  value={data.semesterAnalytics.kpis.totalAbsences ?? 0}
                  subtext="Across conducted sessions"
                  icon={AlertCircle}
                  color="amber"
                />
                <DashboardCard
                  title={`Students < ${data.semesterAnalytics.kpis.threshold ?? 75}%`}
                  value={data.semesterAnalytics.kpis.studentsBelowThreshold ?? 0}
                  subtext={`Out of ${data.semesterAnalytics.kpis.totalStudents ?? 0} students`}
                  icon={Users}
                  color="purple"
                />
              </div>
              {(data.semesterAnalytics.sourceDiscrepancies || []).length > 0 && (
                <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 8, background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', fontSize: 12 }}>
                  <strong>Timetable Discrepancy Flagged:</strong>{' '}
                  {data.semesterAnalytics.sourceDiscrepancies[0].description}
                </div>
              )}
            </div>
          )}

          {/* Department Academic Sections Quick Summary */}
          {(data.sectionsSummary || []).length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '14px',
              backgroundColor: 'var(--bg-card)',
              padding: '16px 20px',
              borderRadius: '14px',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-sm)'
            }}>
              {data.sectionsSummary.map((sec) => (
                <div key={sec.sectionId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-subtle)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>{sec.className} • {sec.sectionName}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {sec.tutorName ? `Class Tutor: ${sec.tutorName} • ` : ''}{sec.totalStudents} Students
                    </div>
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#166534', backgroundColor: '#DCFCE7', padding: '3px 8px', borderRadius: '6px' }}>
                    {sec.attendancePercentage !== null ? `${sec.attendancePercentage}% Att.` : 'No Att.'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Today's Attendance Overview Card with Pie Chart & Choose Class Filter */}
          <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  Today's Attendance Overview
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 0' }}>
                  Live distribution of present, absent, and late student attendance
                </p>
              </div>

              {/* Filter option: Choose Class */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label htmlFor="hod-class-select" style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  Choose Class:
                </label>
                <select
                  id="hod-class-select"
                  value={selectedClass}
                  onChange={(e) => handleClassChange(e.target.value)}
                  disabled={classLoading}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--bg-subtle)',
                    outline: 'none',
                    cursor: 'pointer',
                    minWidth: '220px'
                  }}
                >
                  <option value="ALL">All Classes / Sections</option>
                  {data.classes?.map((c) => (
                    <option key={c.class_id} value={c.class_id}>
                      {c.class_name} • {c.section_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Attendance Overview: Pie Chart + Numbers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', alignItems: 'center', gap: '32px' }}>
              {/* Pie / Donut Chart */}
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '12px' }}>
                <AttendancePieChart
                  present={metrics.todayAttendance?.presentCount || 0}
                  absent={metrics.todayAttendance?.absentCount || 0}
                  late={metrics.todayAttendance?.lateCount || 0}
                  total={metrics.todayAttendance?.totalMarked || 0}
                  size={190}
                  strokeWidth={26}
                />
              </div>

              {/* Numbers & Breakdown List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Total Marked */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'var(--bg-subtle)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#3B82F6' }} />
                    <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>Total Students Marked</span>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {metrics.todayAttendance?.totalMarked || 0}
                  </span>
                </div>

                {/* Present */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'rgba(22, 163, 74, 0.15)', borderRadius: '10px', border: '1px solid rgba(22, 163, 74, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#22C55E' }}>Present</span>
                      <span style={{ fontSize: '11px', color: '#22C55E', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.presentPct || metrics.todayAttendance?.percentage || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#22C55E' }}>
                    {metrics.todayAttendance?.presentCount || 0}
                  </span>
                </div>

                {/* Absent */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'rgba(220, 38, 38, 0.15)', borderRadius: '10px', border: '1px solid rgba(220, 38, 38, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#DC2626' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#EF4444' }}>Absent</span>
                      <span style={{ fontSize: '11px', color: '#EF4444', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.absentPct || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#EF4444' }}>
                    {metrics.todayAttendance?.absentCount || 0}
                  </span>
                </div>

                {/* Late */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'rgba(217, 119, 6, 0.15)', borderRadius: '10px', border: '1px solid rgba(217, 119, 6, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#D97706' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#F59E0B' }}>Late</span>
                      <span style={{ fontSize: '11px', color: '#F59E0B', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.latePct || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#F59E0B' }}>
                    {metrics.todayAttendance?.lateCount || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Announcements Section directly below Today's Attendance Overview */}
          <div className="card" style={{ padding: '24px', backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid var(--border-color)', paddingBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  Announcements & Department Circulars
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 0' }}>
                  Official notifications and communications
                </p>
              </div>
              <Link to="/announcements" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                View All Board
              </Link>
            </div>

            {data.recentAnnouncements?.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                No active announcements found.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {data.recentAnnouncements?.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      transition: 'transform 0.1s, box-shadow 0.1s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'gap 8px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                        {a.title}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ backgroundColor: 'rgba(37, 99, 235, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                          {a.target_type === 'SCHOOL' ? 'Campus Wide' : a.target_type}
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '500' }}>
                          {new Date(a.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '20px', marginTop: '8px', marginBottom: '8px' }}>
                      {a.message}
                    </p>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600' }}>
                      Posted by {a.created_by_name || 'Department Administration'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN & PRINCIPAL VIEW */}
      {(role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') && metrics && (
        <>
          <div className="stats-grid">
            <DashboardCard
              title="Total Enrolled Students"
              value={metrics.totalStudents}
              subtext="Active students"
              icon={GraduationCap}
              color="blue"
            />
            <DashboardCard
              title="Teaching Staff"
              value={metrics.totalTeachers}
              subtext="Active faculty"
              icon={Users}
              color="teal"
            />
            <DashboardCard
              title="Today's Attendance"
              value={`${metrics.todayAttendance?.percentage || 0}%`}
              subtext={`${metrics.todayAttendance?.presentCount || 0} Present / ${metrics.todayAttendance?.totalMarked || 0} Marked`}
              icon={CalendarCheck}
              color="teal"
            />
            <DashboardCard
              title="Fee Collections"
              value={`₹${(metrics.fees?.totalCollected || 0).toLocaleString()}`}
              subtext={`₹${(metrics.fees?.outstanding || 0).toLocaleString()} Outstanding`}
              icon={CreditCard}
              color="amber"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            {/* Upcoming Exams Card */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Upcoming Examinations</div>
                <Link to="/examinations" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.upcomingExams?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No upcoming exams scheduled.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Examination</th>
                        <th>Start Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.upcomingExams?.map((e) => (
                        <tr key={e.id}>
                          <td style={{ fontWeight: 600 }}>{e.exam_name}</td>
                          <td>{e.start_date ? new Date(e.start_date).toLocaleDateString() : 'TBA'}</td>
                          <td>
                            <span className="badge badge-info">{e.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* School Bulletins */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Recent Announcements</div>
                <Link to="/announcements" className="btn btn-secondary btn-sm">
                  View Board
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.recentAnnouncements?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No recent announcements posted.
                  </div>
                ) : (
                  <div style={{ padding: '8px 16px' }}>
                    {data.recentAnnouncements?.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          padding: '12px 8px',
                          borderBottom: '1px solid var(--border-color)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{a.title}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {new Date(a.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                          {a.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* TEACHER VIEW */}
      {role === 'TEACHER' && metrics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* 1. Sleek, Compact Status Strip */}
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: '14px',
            border: '1px solid var(--border-color)',
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF'
              }}>
                <CalendarClock size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    Welcome, {data.teacherProfile?.full_name || user?.fullName || 'Faculty'}
                  </span>
                  {data.todayCal?.dayOrder && (
                    <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--brand-l20)', backgroundColor: 'rgba(37, 99, 235, 0.15)', padding: '2px 8px', borderRadius: '6px' }}>
                      Day Order {data.todayCal.dayOrder} Active
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {user?.institute?.name || 'Academic Portal'} {data.teacherProfile?.department ? `• ${data.teacherProfile.department}` : ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                to="/timetable"
                className="btn btn-secondary btn-sm"
                style={{ fontWeight: '700', fontSize: '12px', padding: '7px 14px' }}
              >
                <Clock size={14} style={{ marginRight: 5 }} /> Master Timetable
              </Link>
              <Link
                to="/attendance"
                className="btn btn-primary btn-sm"
                style={{ fontWeight: '700', fontSize: '12px', padding: '7px 16px' }}
              >
                <CheckCircle2 size={14} style={{ marginRight: 5 }} /> Mark Attendance
              </Link>
            </div>
          </div>

          {/* 2. Minimized 4 KPI Cards */}
          <div className="stats-grid">
            <DashboardCard
              title="Today's Schedule"
              value={`${data.todayTimetable?.length ?? 0} Periods`}
              subtext={data.todayCal?.dayOrder ? `Day Order ${data.todayCal.dayOrder}` : 'Current Schedule'}
              icon={Clock}
              color="blue"
            />
            <DashboardCard
              title="Assigned Classes"
              value={metrics.assignedClassesCount ?? 0}
              subtext={Array.from(new Set((data.assignments || []).map(a => a.section_name))).join(' & ') || 'No assignments'}
              icon={BookOpen}
              color="teal"
            />
            <DashboardCard
              title="Class Tutor"
              value={data.tutoredSection?.sectionName || '—'}
              subtext={data.tutoredSection ? `${data.tutoredSection.totalStudents} Students` : 'Not Assigned'}
              icon={Users}
              color="emerald"
            />
            <DashboardCard
              title="Pending Leaves"
              value={`${data.tutoredSection?.pendingLeavesCount ?? metrics.pendingLeavesCount ?? 0} Requests`}
              subtext="Review OD / Medical"
              icon={AlertCircle}
              color="amber"
            />
          </div>

          {data.semesterAnalytics?.kpis && (
            <div style={{ marginTop: 16, marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <DashboardCard
                  title="Overall Semester Attendance"
                  value={`${data.semesterAnalytics.kpis.overallAttendancePercentage ?? 0}%`}
                  subtext={`Threshold: ${data.semesterAnalytics.kpis.threshold ?? 75}%`}
                  icon={CheckCircle2}
                  color="blue"
                />
                <DashboardCard
                  title="Conducted Sessions"
                  value={`${data.semesterAnalytics.kpis.totalConductedSessions ?? 0} / ${data.semesterAnalytics.kpis.totalScheduledSessions ?? 0}`}
                  subtext="Conducted / Scheduled"
                  icon={CalendarCheck}
                  color="teal"
                />
                <DashboardCard
                  title="Total Absences"
                  value={data.semesterAnalytics.kpis.totalAbsences ?? 0}
                  subtext="Across conducted sessions"
                  icon={AlertCircle}
                  color="amber"
                />
                <DashboardCard
                  title={`Students < ${data.semesterAnalytics.kpis.threshold ?? 75}%`}
                  value={data.semesterAnalytics.kpis.studentsBelowThreshold ?? 0}
                  subtext={`Out of ${data.semesterAnalytics.kpis.totalStudents ?? 0} students`}
                  icon={Users}
                  color="purple"
                />
              </div>
            </div>
          )}

          {/* 3. Clean Two-Column Layout */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px', alignItems: 'start' }}>
            
            {/* Left Column: My Teaching Sections & Schedule Summary */}
            <div className="card" style={{ borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px', backgroundColor: 'var(--bg-card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={18} color="var(--brand-l20)" />
                  <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    Assigned Classes & Schedule
                  </span>
                </div>
                <Link to="/timetable" style={{ fontSize: '12px', fontWeight: '700', color: 'var(--brand-l20)', textDecoration: 'none' }}>
                  Full Timetable →
                </Link>
              </div>

              {/* Today's Schedule Status Note */}
              <div style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '16px'
              }}>
                <CheckCircle2 size={16} color="#16A34A" />
                <div style={{ fontSize: '12px', color: '#166534', fontWeight: '600' }}>
                  {(data.todayTimetable?.length || 0) > 0
                    ? `${data.todayTimetable.length} scheduled lecture period(s) today.`
                    : `No scheduled lecture periods today.${data.todayCal?.dayOrder ? ` (Day Order ${data.todayCal.dayOrder})` : ''}`}
                </div>
              </div>

              {/* Clean Sections List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(data.assignments || []).length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No course assignments found in database.
                  </div>
                ) : data.assignments.map((a) => {
                  const isTutoredSec = data.tutoredSection && a.section_name === data.tutoredSection.sectionName;
                  return (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          {a.class_name} • {a.section_name}
                        </span>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: isTutoredSec ? '#DCFCE7' : '#DBEAFE',
                          color: isTutoredSec ? '#166534' : '#1E40AF'
                        }}>
                          {isTutoredSec ? 'Class Tutor' : 'Course Faculty'}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                        {a.subject_name}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Link
                        to="/attendance"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '11px', padding: '4px 10px', fontWeight: '700' }}
                      >
                        Attendance
                      </Link>
                      <Link
                        to="/classroom"
                        className="btn btn-primary btn-sm"
                        style={{ fontSize: '11px', padding: '4px 10px', fontWeight: '700' }}
                      >
                        Classroom
                      </Link>
                    </div>
                  </div>
                );
                })}
              </div>
            </div>

            {/* Right Column: Campus Bulletins & Tutor Quick Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Campus Bulletins (Clean Compact View) */}
              <div className="card" style={{ borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px', backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Megaphone size={17} color="#D97706" />
                    <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Department Bulletins
                    </span>
                  </div>
                  <Link to="/announcements" style={{ fontSize: '12px', fontWeight: '700', color: 'var(--brand-l20)', textDecoration: 'none' }}>
                    View All →
                  </Link>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {data.announcements?.slice(0, 3).map((a, idx) => (
                    <div
                      key={a.id || idx}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {a.title}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                        </span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0', lineHeight: '1.4', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {a.message}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tutor & Profile Quick Strip */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                borderRadius: '14px',
                border: '1px solid var(--border-color)',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    Faculty Profile & Mentorship
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    View your assigned courses & schedule
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Link
                    to="/leaves"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11.5px', fontWeight: '700', color: '#B45309', backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}
                  >
                    Leaves ({data.tutoredSection?.pendingLeavesCount ?? metrics.pendingLeavesCount ?? 0})
                  </Link>
                  <Link
                    to="/profile"
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '11.5px', fontWeight: '700' }}
                  >
                    View Profile →
                  </Link>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* PARENT VIEW */}
      {role === 'PARENT' && (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div className="card-title">Linked Wards / Students</div>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Admission No</th>
                    <th>Class</th>
                    <th>Section</th>
                    <th>Roll No</th>
                  </tr>
                </thead>
                <tbody>
                  {data.children?.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.full_name}</td>
                      <td>{c.admission_number}</td>
                      <td>{c.class_name || 'N/A'}</td>
                      <td>{c.section_name || 'N/A'}</td>
                      <td>{c.roll_number || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Fee Invoices</div>
                <Link to="/fees" className="btn btn-secondary btn-sm">View Fees</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.feeInvoices?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No fee invoices issued.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Student</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.feeInvoices?.map((inv) => (
                        <tr key={inv.id}>
                          <td>{inv.invoice_number}</td>
                          <td>{inv.student_name}</td>
                          <td>₹{Number(inv.total_amount).toLocaleString()}</td>
                          <td>
                            <span className={`badge ${inv.status === 'PAID' ? 'badge-success' : 'badge-warning'}`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Upcoming Homework</div>
                <Link to="/homework" className="btn btn-secondary btn-sm">Details</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.upcomingHomework?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No pending homework.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Subject</th>
                        <th>Due Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.upcomingHomework?.map((hw) => (
                        <tr key={hw.id}>
                          <td style={{ fontWeight: 600 }}>{hw.title}</td>
                          <td>{hw.subject_name}</td>
                          <td>{hw.due_date ? new Date(hw.due_date).toLocaleDateString() : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ACCOUNTANT VIEW */}
      {role === 'ACCOUNTANT' && metrics && (
        <>
          <div className="stats-grid">
            <DashboardCard
              title="Total Billed"
              value={`₹${metrics.totalInvoiced.toLocaleString()}`}
              subtext={`${metrics.totalInvoices} Invoices`}
              icon={CreditCard}
              color="blue"
            />
            <DashboardCard
              title="Total Collected"
              value={`₹${metrics.totalCollected.toLocaleString()}`}
              subtext={`${metrics.paidInvoices} Fully Settled`}
              icon={CalendarCheck}
              color="teal"
            />
            <DashboardCard
              title="Outstanding Balance"
              value={`₹${metrics.outstandingBalance.toLocaleString()}`}
              subtext={`${metrics.unpaidInvoices} Unpaid Invoices`}
              icon={Users}
              color="rose"
            />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent Payment Transactions</div>
              <Link to="/fees" className="btn btn-secondary btn-sm">All Invoices</Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {data.recentPayments?.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No payment transactions recorded yet.
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ref Number</th>
                      <th>Student</th>
                      <th>Invoice</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentPayments?.map((p) => (
                      <tr key={p.id}>
                        <td><code>{p.transaction_reference}</code></td>
                        <td style={{ fontWeight: 600 }}>{p.student_name}</td>
                        <td>{p.invoice_number}</td>
                        <td style={{ fontWeight: 700 }}>₹{Number(p.amount).toLocaleString()}</td>
                        <td>{p.payment_method}</td>
                        <td><span className="badge badge-success">{p.status}</span></td>
                        <td>{new Date(p.paid_at || p.created_at).toLocaleDateString()}</td>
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
