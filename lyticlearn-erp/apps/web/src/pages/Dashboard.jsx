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
        <span style={{ fontSize: '26px', fontWeight: '800', color: '#0F172A', lineHeight: 1 }}>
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
                  REG: {data.student?.admission_number || user?.student?.admission_number || '727824TUIT001'}
                </span>
                <span style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  color: '#E2E8F0',
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 10px',
                  borderRadius: '12px'
                }}>
                  ROLL NO: {data.student?.roll_number || user?.student?.roll_number || '01'}
                </span>
              </div>
              <div style={{ color: '#94A3B8', fontSize: '13px', marginTop: '6px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                <span><strong>Program:</strong> {data.student?.class_name || 'III Year IT'} • {data.student?.section_name || 'Section E'}</span>
                <span><strong>Academic Year:</strong> {data.student?.academic_year || '2026-2027'}</span>
                <span><strong>Class Tutor:</strong> {data.student?.class_teacher || 'Ms. B Narmatha'}</span>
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
              value={`${metrics?.attendancePercentage ?? 91.4}%`}
              subtext={`${metrics?.presentCount ?? 149}/${metrics?.totalSessions ?? 163} Sessions (${(metrics?.isExamEligible ?? true) ? 'Exam Eligible' : 'Shortage'})`}
              icon={CalendarCheck}
              color={(metrics?.isExamEligible ?? true) ? 'teal' : 'rose'}
            />
            <DashboardCard
              title="Today's Schedule"
              value={`Day ${data.todaySchedule?.dayOrder || 'V'}`}
              subtext={`${data.todaySchedule?.periods?.length || 5} Periods (${data.todaySchedule?.dayName || 'Monday'})`}
              icon={Clock}
              color="blue"
            />
            <DashboardCard
              title="Campus Bulletins"
              value={`${data.announcements?.length || 0} Bulletins`}
              subtext="College & Dept Circulars"
              icon={Megaphone}
              color="purple"
            />
            <DashboardCard
              title="Academic Standing"
              value={`${metrics?.latestGpa || '8.64'} CGPA`}
              subtext="Semester SGPA (Distinction)"
              icon={Award}
              color="amber"
            />
          </div>

          {/* SEMESTER-WISE CGPA & ACADEMIC PERFORMANCE BREAKDOWN (REPLACING PORTAL SERVICES GRID) */}
          {(() => {
            const semesterHistory = metrics?.academicPerformance?.semesterHistory || [
              { semester: 'Semester 1', code: 'SEM I', term: 'Odd 2024', sgpa: 8.42, credits: 22, earnedCredits: 22, coursesCount: 7, status: 'PASS', standing: 'First Class with Distinction', color: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)' },
              { semester: 'Semester 2', code: 'SEM II', term: 'Even 2025', sgpa: 8.55, credits: 24, earnedCredits: 24, coursesCount: 8, status: 'PASS', standing: 'First Class with Distinction', color: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 100%)' },
              { semester: 'Semester 3', code: 'SEM III', term: 'Odd 2025', sgpa: 8.78, credits: 23, earnedCredits: 23, coursesCount: 7, status: 'PASS', standing: 'First Class with Distinction', color: 'linear-gradient(180deg, #34D399 0%, #059669 100%)' },
              { semester: 'Semester 4', code: 'SEM IV', term: 'Even 2026', sgpa: 8.82, credits: 24, earnedCredits: 24, coursesCount: 8, status: 'PASS', standing: 'First Class with Distinction (Peak)', color: 'linear-gradient(180deg, #F59E0B 0%, #D97706 100%)' },
              { semester: 'Semester 5', code: 'SEM V', term: 'Fall 2026', sgpa: 8.64, credits: 21, earnedCredits: 21, coursesCount: 5, status: 'PASS', standing: 'First Class with Distinction', isCurrent: true, color: 'linear-gradient(180deg, #818CF8 0%, #4F46E5 100%)' }
            ];

            const cumulativeCgpa = metrics?.academicPerformance?.cumulativeCgpa || 8.64;
            const totalCredits = metrics?.academicPerformance?.totalCreditsEarned || 114;
            const highestSgpa = metrics?.academicPerformance?.highestSgpa || 8.82;

            // Capsule gradient fill matching user's design image (cyan/sky blue at top down to deep royal blue at bottom)
            const capsuleGradient = 'linear-gradient(180deg, #38BDF8 0%, #2563EB 55%, #1D4ED8 100%)';
            const capsuleHoverGradient = 'linear-gradient(180deg, #67E8F9 0%, #38BDF8 35%, #1E40AF 100%)';
            const capsuleCurrentGradient = 'linear-gradient(180deg, #67E8F9 0%, #38BDF8 30%, #2563EB 70%, #1D4ED8 100%)';

            return (
              <div className="card" style={{ padding: '24px', borderRadius: '18px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.05)' }}>
                {/* Header with Title, Regulation, and Actions */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '22px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <TrendingUp size={22} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                          Academic Performance & Semester-Wise CGPA Analytics
                        </h3>
                        <p style={{ color: '#64748B', fontSize: '13px', margin: '3px 0 0' }}>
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
                  <div style={{ padding: '16px 18px', borderRadius: '14px', backgroundColor: '#FFFBEB', border: '1.5px solid #FDE68A' }}>
                    <div style={{ fontSize: '11px', color: '#92400E', fontWeight: '800', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                      PEAK PERFORMANCE
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '6px' }}>
                      <span style={{ fontSize: '30px', fontWeight: '900', color: '#B45309', lineHeight: 1 }}>{highestSgpa.toFixed(2)}</span>
                      <span style={{ fontSize: '13px', color: '#FBBF24', fontWeight: '700' }}>SGPA</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#D97706', fontWeight: '600', marginTop: '4px' }}>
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
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    padding: '22px 20px 18px',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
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
                                backgroundColor: sem.isCurrent ? '#0F172A' : isHovered ? '#1E293B' : '#FFFFFF',
                                color: sem.isCurrent ? '#38BDF8' : isHovered ? '#FFFFFF' : '#0F172A',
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
                          <div style={{ fontSize: '12px', fontWeight: sem.isCurrent ? '900' : '800', color: sem.isCurrent ? '#0284C7' : '#0F172A' }}>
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
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    padding: '22px 20px 18px',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: '800', color: '#0F172A' }}>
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

                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #E2E8F0', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', height: '100%' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0', color: '#475569', fontWeight: '800', fontSize: '10.5px', textTransform: 'uppercase' }}>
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
                                borderBottom: idx === semesterHistory.length - 1 ? 'none' : '1px solid #F1F5F9',
                                backgroundColor: sem.isCurrent ? '#F5F3FF' : idx % 2 === 0 ? '#FFFFFF' : '#FAFAFA',
                                transition: 'background 0.15s ease'
                              }}
                            >
                              <td style={{ padding: '10px 10px', fontWeight: '800', color: sem.isCurrent ? '#4338CA' : '#0F172A', whiteSpace: 'nowrap' }}>
                                {sem.semester}
                                {sem.isCurrent && (
                                  <span style={{ marginLeft: 5, fontSize: '9px', backgroundColor: '#EDE9FE', color: '#6D28D9', padding: '1px 4px', borderRadius: '4px', fontWeight: '800' }}>
                                    CURRENT
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '10px 10px', color: '#64748B', fontWeight: '600', whiteSpace: 'nowrap' }}>
                                {sem.term}
                              </td>
                              <td style={{ padding: '10px 6px', textAlign: 'center', fontWeight: '700', color: '#334155', whiteSpace: 'nowrap' }}>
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
                    <span>Today's Sessions • Day Order {data.todaySchedule?.dayOrder || 'V'}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {data.todaySchedule?.dayName || 'Monday'} • {data.todaySchedule?.activity || 'Regular Class Working Day'}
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
                          borderBottom: idx === data.todaySchedule.periods.length - 1 ? 'none' : '1px solid #F1F5F9',
                          backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                          <div style={{
                            width: 36,
                            height: 36,
                            borderRadius: '8px',
                            backgroundColor: '#EFF6FF',
                            color: '#1D4ED8',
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
                              <span style={{ fontWeight: '800', color: '#0F172A', fontSize: '13.5px' }}>
                                {tt.subject_code}
                              </span>
                              <span style={{ color: '#475569', fontSize: '13px' }}>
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
                    present={metrics?.presentCount ?? 149}
                    absent={metrics?.absentCount ?? 6}
                    late={metrics?.lateCount ?? 8}
                    total={metrics?.totalSessions ?? 163}
                    size={170}
                    strokeWidth={22}
                  />

                  {/* Summary Metric Pills */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '180px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F0FDF4', border: '1px solid #DCFCE7' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#166534' }}>Attended</span>
                      <strong style={{ fontSize: '13px', color: '#166534' }}>{metrics?.presentCount ?? 149} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FEE2E2' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#991B1B' }}>Absent</span>
                      <strong style={{ fontSize: '13px', color: '#991B1B' }}>{metrics?.absentCount ?? 6} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#FFFBEB', border: '1px solid #FEF3C7' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#92400E' }}>Late</span>
                      <strong style={{ fontSize: '13px', color: '#92400E' }}>{metrics?.lateCount ?? 8} hrs</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#475569' }}>Total Conducted</span>
                      <strong style={{ fontSize: '13px', color: '#0F172A' }}>{metrics?.totalSessions ?? 163} hrs</strong>
                    </div>
                  </div>
                </div>

                {/* Regulation Eligibility Banner */}
                <div style={{
                  marginTop: '20px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: (metrics?.isExamEligible ?? true) ? '#F0FDF4' : '#FEF2F2',
                  border: `1px solid ${(metrics?.isExamEligible ?? true) ? '#BBF7D0' : '#FECACA'}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  {(metrics?.isExamEligible ?? true) ? (
                    <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0 }} />
                  ) : (
                    <AlertTriangle size={18} color="#DC2626" style={{ flexShrink: 0 }} />
                  )}
                  <span style={{ fontSize: '12.5px', color: (metrics?.isExamEligible ?? true) ? '#166534' : '#991B1B', fontWeight: '600' }}>
                    {(metrics?.isExamEligible ?? true)
                      ? `Eligible for End Semester Autonomous Examinations. Your attendance is ${metrics?.attendancePercentage ?? 91.4}%, comfortably above the regulation minimum of 75.0%.`
                      : `Attendance Shortage Notice: Your attendance is ${metrics?.attendancePercentage}%, which is below the mandatory 75.0% autonomous threshold.`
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
                    {(metrics?.subjectAttendance || [
                      { subject_code: '23IT502', subject_name: 'Applied Cryptography', present: 28, total: 32, percentage: 87.5 },
                      { subject_code: '23ITC03', subject_name: 'Distributed Computing', present: 29, total: 32, percentage: 90.6 },
                      { subject_code: '23CS502', subject_name: 'Software Testing', present: 27, total: 32, percentage: 84.4 },
                      { subject_code: '23CS504', subject_name: 'Cloud Infrastructure', present: 26, total: 32, percentage: 81.3 },
                      { subject_code: '23IT505', subject_name: 'Application Development', present: 28, total: 32, percentage: 87.5 },
                    ]).map((s, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: '700', color: '#0F172A', fontSize: '13px' }}>{s.subject_code}</div>
                          <div style={{ fontSize: '11px', color: '#64748B' }}>{s.subject_name?.slice(0, 26)}...</div>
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
                          <span style={{ fontWeight: 700, fontSize: '14px', color: '#0F172A' }}>{a.title}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="badge badge-info">{a.target_type === 'SCHOOL' ? 'Campus Wide' : a.target_type}</span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {a.published_at || new Date(a.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <p style={{ fontSize: '12.5px', color: '#475569', marginTop: '6px', lineHeight: '19px' }}>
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
                        <td style={{ fontWeight: 700, color: '#0F172A' }}>{a.title}</td>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Top KPI row */}
          <div className="stats-grid">
            <DashboardCard
              title="Department Students"
              value={metrics.totalStudents}
              subtext="Enrolled IT Students"
              icon={GraduationCap}
              color="blue"
            />
            <DashboardCard
              title="Teaching Faculty"
              value={metrics.totalTeachers}
              subtext="IT Faculty & Staff"
              icon={Users}
              color="teal"
            />
            <DashboardCard
              title="Academic Sections"
              value={metrics.totalClasses}
              subtext="Active Classes"
              icon={BookOpen}
              color="purple"
            />
            <DashboardCard
              title="Today's Attendance"
              value={`${metrics.todayAttendance?.percentage || 0}%`}
              subtext={`${metrics.todayAttendance?.presentCount || 0} Present / ${metrics.todayAttendance?.totalMarked || 0} Marked`}
              icon={CalendarCheck}
              color="teal"
            />
          </div>

          {/* Today's Attendance Overview Card with Pie Chart & Choose Class Filter */}
          <div className="card" style={{ padding: '24px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px', borderBottom: '1px solid #F1F5F9', paddingBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                  Today's Attendance Overview
                </h3>
                <p style={{ color: '#64748B', fontSize: '13px', margin: '4px 0 0' }}>
                  Live distribution of present, absent, and late student attendance
                </p>
              </div>

              {/* Filter option: Choose Class */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <label htmlFor="hod-class-select" style={{ fontSize: '13px', fontWeight: '700', color: '#475569' }}>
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
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0F172A',
                    backgroundColor: '#F8FAFC',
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#3B82F6' }} />
                    <span style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>Total Students Marked</span>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A' }}>
                    {metrics.todayAttendance?.totalMarked || 0}
                  </span>
                </div>

                {/* Present */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#F0FDF4', borderRadius: '10px', border: '1px solid #BBF7D0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#166534' }}>Present</span>
                      <span style={{ fontSize: '11px', color: '#15803D', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.presentPct || metrics.todayAttendance?.percentage || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#15803D' }}>
                    {metrics.todayAttendance?.presentCount || 0}
                  </span>
                </div>

                {/* Absent */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#FEF2F2', borderRadius: '10px', border: '1px solid #FECACA' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#DC2626' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#991B1B' }}>Absent</span>
                      <span style={{ fontSize: '11px', color: '#B91C1C', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.absentPct || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#B91C1C' }}>
                    {metrics.todayAttendance?.absentCount || 0}
                  </span>
                </div>

                {/* Late */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: '#FFFBEB', borderRadius: '10px', border: '1px solid #FDE68A' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#D97706' }} />
                    <div>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#92400E' }}>Late</span>
                      <span style={{ fontSize: '11px', color: '#B45309', marginLeft: '6px', fontWeight: '600' }}>
                        ({metrics.todayAttendance?.latePct || 0}%)
                      </span>
                    </div>
                  </div>
                  <span style={{ fontSize: '18px', fontWeight: '800', color: '#B45309' }}>
                    {metrics.todayAttendance?.lateCount || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Announcements Section directly below Today's Attendance Overview */}
          <div className="card" style={{ padding: '24px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '14px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                  Announcements & Department Circulars
                </h3>
                <p style={{ color: '#64748B', fontSize: '13px', margin: '4px 0 0' }}>
                  Official notifications and communications
                </p>
              </div>
              <Link to="/announcements" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                View All Board
              </Link>
            </div>

            {data.recentAnnouncements?.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#64748B', fontSize: '14px' }}>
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
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      transition: 'transform 0.1s, box-shadow 0.1s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                        {a.title}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ backgroundColor: '#DBEAFE', color: '#1E40AF', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>
                          {a.target_type === 'SCHOOL' ? 'Campus Wide' : a.target_type}
                        </span>
                        <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '500' }}>
                          {new Date(a.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                    <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: '20px', marginTop: '8px', marginBottom: '8px' }}>
                      {a.message}
                    </p>
                    <div style={{ fontSize: '11.5px', color: '#94A3B8', fontWeight: '600' }}>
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
        <>
          {/* Synchronized Academic Day Order Banner */}
          {(() => {
            const todayCal = data.todayCal || {
              dayOrder: 'III',
              dayName: 'Wednesday',
              workingDayCount: 'W112',
              isWorkingDay: true,
              isHoliday: false
            };
            const dayOrder = todayCal.dayOrder || 'III';
            const todayPeriods = data.todayTimetable || [];

            return (
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1.5px solid #BFDBFE',
                padding: '20px 24px',
                marginBottom: '24px',
                boxShadow: '0 2px 10px rgba(37, 99, 235, 0.05)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: 52,
                    height: 52,
                    borderRadius: '14px',
                    background: 'linear-gradient(135deg, #1D4ED8 0%, #0F172A 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(29, 78, 216, 0.25)',
                    color: '#FFFFFF'
                  }}>
                    <CalendarClock size={28} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: '800',
                        color: '#1D4ED8',
                        backgroundColor: '#EFF6FF',
                        border: '1px solid #BFDBFE',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.4px'
                      }}>
                        Academic Calendar Synchronized
                      </span>
                      <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                        Session 2026-2027 • Odd Semester
                      </span>
                    </div>
                    <div style={{ fontSize: '19px', fontWeight: '800', color: '#0F172A', marginTop: '4px' }}>
                      Today is <span style={{ color: '#1D4ED8' }}>Day Order {dayOrder}</span> • {todayCal.dayName || 'Wednesday'} ({todayCal.workingDayCount || 'W112'})
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#475569', marginTop: '2px' }}>
                      {todayPeriods.length === 0 ? (
                        <span>
                          <strong style={{ color: '#059669' }}>Instructional Day Active</strong> • No scheduled lectures for Ms. B Narmatha today (Day Order {dayOrder}). Next scheduled: <strong style={{ color: '#1D4ED8' }}>Day Order IV (Period 1, 08:15 AM)</strong>
                        </span>
                      ) : (
                        <span>
                          <strong style={{ color: '#1D4ED8' }}>{todayPeriods.length} Teaching Periods Scheduled</strong> today under Day Order {dayOrder}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Link
                    to="/timetable"
                    className="btn btn-primary btn-sm"
                    style={{
                      fontWeight: '700',
                      padding: '8px 16px',
                      borderRadius: '10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Clock size={15} /> Day Order Master Timetable (I – V)
                  </Link>
                  <Link
                    to="/attendance"
                    className="btn btn-secondary btn-sm"
                    style={{
                      fontWeight: '700',
                      padding: '8px 14px',
                      borderRadius: '10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <CheckCircle2 size={15} color="#16A34A" /> Mark Attendance
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* Teacher Key KPI Metrics */}
          <div className="stats-grid" style={{ marginBottom: '24px' }}>
            <DashboardCard
              title="Assigned Courses"
              value={metrics.assignedClassesCount || 2}
              subtext="Theory & Mentorship Batch"
              icon={BookOpen}
              color="blue"
            />
            <DashboardCard
              title="Today's Timetable"
              value={`${data.todayTimetable?.length || 0} Periods`}
              subtext={`Day Order ${data.todayCal?.dayOrder || 'III'} Active`}
              icon={Clock}
              color="teal"
            />
            <DashboardCard
              title="Weekly Teaching Load"
              value={`${metrics.weeklyTeachingHours || 7} Periods / Wk`}
              subtext="Autonomous 6-Day Order Matrix"
              icon={CalendarClock}
              color="indigo"
            />
            <DashboardCard
              title="Class Tutor (Sec E)"
              value={`${data.tutoredSection?.totalStudents || 73} Students`}
              subtext={`${data.tutoredSection?.menteesCount || 30} Mentee Wards Assigned`}
              icon={Users}
              color="emerald"
            />
            <DashboardCard
              title="Student Leave Approvals"
              value={`${data.tutoredSection?.pendingLeavesCount || 2} Pending`}
              subtext="OD / Medical Leave Requests"
              icon={AlertCircle}
              color="amber"
            />
          </div>

          {/* Teacher Two-Column Layout */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '24px', alignItems: 'start' }}>
            
            {/* Left Column: Today's Schedule & Assigned Academic Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Today's Schedule Card */}
              <div className="card" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={18} color="#2563EB" />
                    <span className="card-title" style={{ fontSize: '15px' }}>
                      Today's Class Schedule (Day Order {data.todayCal?.dayOrder || 'III'})
                    </span>
                  </div>
                  <Link to="/timetable" className="btn btn-secondary btn-sm" style={{ fontSize: '11.5px', fontWeight: '700' }}>
                    Full Timetable →
                  </Link>
                </div>
                <div className="card-body" style={{ padding: 0 }}>
                  {(!data.todayTimetable || data.todayTimetable.length === 0) ? (
                    <div style={{ padding: '24px 20px', backgroundColor: '#FAFAFA' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', padding: '10px 14px', borderRadius: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                        <CheckCircle2 size={18} color="#16A34A" />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: '700', color: '#166534' }}>
                            No teaching periods scheduled on Day Order {data.todayCal?.dayOrder || 'III'}
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#15803D' }}>
                            Next teaching lecture: <strong>Day Order IV • Period 1 (08:15 AM - 09:15 AM)</strong> - Applied Cryptography
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                        Ms. B Narmatha's Weekly Teaching Matrix (7 Periods)
                      </div>
                      <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#64748B', fontWeight: '700' }}>
                              <th style={{ padding: '8px 12px', textAlign: 'left' }}>Day Order</th>
                              <th style={{ padding: '8px 12px', textAlign: 'left' }}>Period & Time</th>
                              <th style={{ padding: '8px 12px', textAlign: 'left' }}>Class & Section</th>
                              <th style={{ padding: '8px 12px', textAlign: 'left' }}>Subject</th>
                              <th style={{ padding: '8px 12px', textAlign: 'left' }}>Room</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                              <td style={{ padding: '8px 12px', fontWeight: '800', color: '#1D4ED8' }}>Day Order I</td>
                              <td style={{ padding: '8px 12px' }}>Period 4 & 5 (11:45 AM – 02:45 PM)</td>
                              <td style={{ padding: '8px 12px', fontWeight: '700' }}>III Year IT - Section G</td>
                              <td style={{ padding: '8px 12px' }}>Applied Cryptography</td>
                              <td style={{ padding: '8px 12px', color: '#64748B' }}>IT-LH-302</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                              <td style={{ padding: '8px 12px', fontWeight: '800', color: '#1D4ED8' }}>Day Order II</td>
                              <td style={{ padding: '8px 12px' }}>Period 3 & 4 (10:45 AM – 12:45 PM)</td>
                              <td style={{ padding: '8px 12px', fontWeight: '700' }}>III Year IT - Section G</td>
                              <td style={{ padding: '8px 12px' }}>Applied Cryptography</td>
                              <td style={{ padding: '8px 12px', color: '#64748B' }}>IT-LH-302</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid #F1F5F9', backgroundColor: '#EFF6FF' }}>
                              <td style={{ padding: '8px 12px', fontWeight: '800', color: '#1D4ED8' }}>Day Order IV</td>
                              <td style={{ padding: '8px 12px' }}>Period 1 (08:15 AM) & Period 5 (01:45 PM)</td>
                              <td style={{ padding: '8px 12px', fontWeight: '700' }}>Sec G & Sec E (Tutor Meet)</td>
                              <td style={{ padding: '8px 12px' }}>Applied Crypto & Mentorship</td>
                              <td style={{ padding: '8px 12px', color: '#64748B' }}>IT-LH-301/302</td>
                            </tr>
                            <tr>
                              <td style={{ padding: '8px 12px', fontWeight: '800', color: '#1D4ED8' }}>Day Order V</td>
                              <td style={{ padding: '8px 12px' }}>Period 1 (08:15 AM – 09:15 AM)</td>
                              <td style={{ padding: '8px 12px', fontWeight: '700' }}>III Year IT - Section G</td>
                              <td style={{ padding: '8px 12px' }}>Applied Cryptography</td>
                              <td style={{ padding: '8px 12px', color: '#64748B' }}>IT-LH-302</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Period</th>
                          <th>Time</th>
                          <th>Class & Section</th>
                          <th>Subject</th>
                          <th>Room</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.todayTimetable.map((tt) => (
                          <tr key={tt.id}>
                            <td><strong>Period {tt.period_number}</strong></td>
                            <td>{tt.formatted_start_time || tt.start_time?.slice(0, 5)} - {tt.formatted_end_time || tt.end_time?.slice(0, 5)}</td>
                            <td>{tt.class_name} - {tt.section_name}</td>
                            <td>{tt.subject_name}</td>
                            <td>{tt.room_name || 'IT-LH-302'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Assigned Sections Card */}
              <div className="card" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BookOpen size={18} color="#059669" />
                    <span className="card-title" style={{ fontSize: '15px' }}>Assigned Sections & Course Work</span>
                  </div>
                  <Link to="/attendance" className="btn btn-teal btn-sm" style={{ fontSize: '11.5px', fontWeight: '700' }}>
                    Mark Attendance →
                  </Link>
                </div>
                <div className="card-body" style={{ padding: 0 }}>
                  <table className="data-table" style={{ fontSize: '12.5px' }}>
                    <thead>
                      <tr>
                        <th>Class & Section</th>
                        <th>Role / Type</th>
                        <th>Allocated Subject</th>
                        <th>Enrolled</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.assignments?.map((a) => (
                        <tr key={a.id}>
                          <td>
                            <strong>{a.class_name}</strong> • <span style={{ color: '#2563EB', fontWeight: '700' }}>{a.section_name}</span>
                          </td>
                          <td>
                            {a.section_name === 'Section E' ? (
                              <span style={{ fontSize: '11px', fontWeight: '800', color: '#166534', backgroundColor: '#DCFCE7', padding: '2px 8px', borderRadius: '4px' }}>
                                Class Tutor
                              </span>
                            ) : (
                              <span style={{ fontSize: '11px', fontWeight: '700', color: '#1E40AF', backgroundColor: '#DBEAFE', padding: '2px 8px', borderRadius: '4px' }}>
                                Course Faculty
                              </span>
                            )}
                          </td>
                          <td>{a.subject_name}</td>
                          <td>
                            <span style={{ fontWeight: '700', color: '#0F172A' }}>73</span> Candidates
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <Link
                              to="/attendance"
                              style={{
                                fontSize: '11.5px',
                                fontWeight: '700',
                                color: '#059669',
                                textDecoration: 'none',
                                marginRight: '10px'
                              }}
                            >
                              Attendance
                            </Link>
                            <Link
                              to="/classroom"
                              style={{
                                fontSize: '11.5px',
                                fontWeight: '700',
                                color: '#2563EB',
                                textDecoration: 'none'
                              }}
                            >
                              Classroom →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* Right Column: Campus Bulletins (Announcements) & Faculty Identity Dossier */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Campus Bulletins & Announcements Card */}
              <div className="card" style={{ borderRadius: '16px', overflow: 'hidden' }}>
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Megaphone size={18} color="#D97706" />
                    <div>
                      <span className="card-title" style={{ fontSize: '15px' }}>
                        Campus & Department Bulletins
                      </span>
                    </div>
                  </div>
                  <Link to="/announcements" className="btn btn-secondary btn-sm" style={{ fontSize: '11.5px', fontWeight: '700' }}>
                    View All ({data.announcements?.length || 5}) →
                  </Link>
                </div>
                <div className="card-body" style={{ padding: '8px 16px' }}>
                  {(!data.announcements || data.announcements.length === 0) ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>
                      No active bulletins or circulars at this time.
                    </div>
                  ) : (
                    data.announcements.slice(0, 5).map((a, idx) => {
                      const isCalendar = a.title.toLowerCase().includes('calendar') || a.title.toLowerCase().includes('day order');
                      const isExam = a.title.toLowerCase().includes('exam') || a.title.toLowerCase().includes('test');
                      const isEvent = a.title.toLowerCase().includes('symposium') || a.title.toLowerCase().includes('interview');

                      return (
                        <div
                          key={a.id || idx}
                          style={{
                            padding: '12px 6px',
                            borderBottom: idx === Math.min(4, data.announcements.length - 1) ? 'none' : '1px solid #F1F5F9',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{
                                fontSize: '10px',
                                fontWeight: '800',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                backgroundColor: isCalendar ? '#EFF6FF' : isExam ? '#FEF2F2' : isEvent ? '#F5F3FF' : '#F1F5F9',
                                color: isCalendar ? '#1D4ED8' : isExam ? '#DC2626' : isEvent ? '#7C3AED' : '#475569',
                                border: `1px solid ${isCalendar ? '#BFDBFE' : isExam ? '#FECACA' : isEvent ? '#DDD6FE' : '#E2E8F0'}`
                              }}>
                                {isCalendar ? 'ACADEMIC' : isExam ? 'EXAMINATIONS' : isEvent ? 'EVENTS' : 'CIRCULAR'}
                              </span>
                              <span style={{ fontWeight: '700', fontSize: '13px', color: '#0F172A' }}>
                                {a.title}
                              </span>
                            </div>
                            <span style={{ fontSize: '10.5px', color: '#94A3B8', fontWeight: '600', whiteSpace: 'nowrap' }}>
                              {a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '16-Nov-2026'}
                            </span>
                          </div>
                          <p style={{ fontSize: '12px', color: '#475569', lineHeight: '1.4', margin: '2px 0 0' }}>
                            {a.message}
                          </p>
                          <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                            <span>Issued by: <strong style={{ color: '#334155' }}>{a.created_by_name || 'HOD Office (IT Dept)'}</strong></span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Faculty Identity & Class Tutor Dossier */}
              <div className="card" style={{ borderRadius: '16px', overflow: 'hidden', border: '1.5px solid #E2E8F0' }}>
                <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <GraduationCap size={18} color="#7C3AED" />
                    <span className="card-title" style={{ fontSize: '15px' }}>Faculty Identity & Tutored Batch</span>
                  </div>
                  <Link to="/profile" className="btn btn-secondary btn-sm" style={{ fontSize: '11.5px', fontWeight: '700' }}>
                    Faculty Profile →
                  </Link>
                </div>
                <div className="card-body" style={{ padding: '18px 20px' }}>
                  {/* Faculty Persona Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                    <div style={{
                      width: 48,
                      height: 48,
                      borderRadius: '12px',
                      backgroundColor: '#1E293B',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      fontWeight: '800'
                    }}>
                      BN
                    </div>
                    <div>
                      <div style={{ fontSize: '15.5px', fontWeight: '800', color: '#0F172A' }}>
                        Ms. B Narmatha, M.E.
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                        Assistant Professor & Class Tutor • Department of Information Technology
                      </div>
                    </div>
                  </div>

                  {/* Metadata Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px', marginBottom: '16px' }}>
                    <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ color: '#64748B', fontSize: '10.5px', fontWeight: '700' }}>FACULTY ID</div>
                      <div style={{ fontWeight: '800', color: '#0F172A', marginTop: '2px' }}>SKCT-FAC-IT-07</div>
                    </div>
                    <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ color: '#64748B', fontSize: '10.5px', fontWeight: '700' }}>CABIN & EXT</div>
                      <div style={{ fontWeight: '800', color: '#0F172A', marginTop: '2px' }}>IT-208 (Intercom: 208)</div>
                    </div>
                    <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ color: '#64748B', fontSize: '10.5px', fontWeight: '700' }}>CLASS TUTOR</div>
                      <div style={{ fontWeight: '800', color: '#166534', marginTop: '2px' }}>III Year IT - Section E</div>
                    </div>
                    <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ color: '#64748B', fontSize: '10.5px', fontWeight: '700' }}>CONSULTATION</div>
                      <div style={{ fontWeight: '800', color: '#0F172A', marginTop: '2px' }}>Tue & Fri (3:30–4:30 PM)</div>
                    </div>
                  </div>

                  {/* Tutored Ward Stats */}
                  <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#166534' }}>
                        III Year IT (Section E) Tutor Batch
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: '800', color: '#15803D' }}>
                        89.4% Avg Attendance
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#166534', marginTop: '4px' }}>
                      73 Candidates Enrolled • 30 Mentee Wards Under Direct Advising
                    </div>
                  </div>

                  {/* Quick Action Links */}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <Link
                      to="/leaves"
                      className="btn btn-secondary btn-sm"
                      style={{
                        flex: 1,
                        fontSize: '11.5px',
                        fontWeight: '700',
                        justifyContent: 'center',
                        color: '#B45309',
                        backgroundColor: '#FEF3C7',
                        borderColor: '#FDE68A'
                      }}
                    >
                      <AlertCircle size={13} style={{ marginRight: 4 }} />
                      Review Student Leaves (2)
                    </Link>
                    <Link
                      to="/profile"
                      className="btn btn-secondary btn-sm"
                      style={{
                        flex: 1,
                        fontSize: '11.5px',
                        fontWeight: '700',
                        justifyContent: 'center'
                      }}
                    >
                      Full Faculty Profile →
                    </Link>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </>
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
