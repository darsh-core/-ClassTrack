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
  Sparkles,
  Check,
  FileText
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

          {/* Overall Features for Student Login - Interactive Services Grid */}
          <div className="card" style={{ padding: '20px', borderRadius: '16px', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', margin: 0 }}>
                  Student Portal Services
                </h3>
                <p style={{ color: '#64748B', fontSize: '12.5px', margin: '2px 0 0' }}>
                  Quick access to all 11 student academic and operational modules
                </p>
              </div>
              <span className="badge badge-info" style={{ fontWeight: '700' }}>
                11 Active Modules
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: '12px'
            }}>
              <Link to="/attendance" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CalendarCheck size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Attendance</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>{metrics?.attendancePercentage ?? 91.4}% • Status & Logs</div>
                  </div>
                </div>
              </Link>

              <Link to="/calendar" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#E0F2FE', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CalendarDays size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Academic Calendar</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Day Orders & Holidays</div>
                  </div>
                </div>
              </Link>

              <Link to="/timetable" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#EEF2FF', color: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Clock size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Timetable</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Section E Periods & Labs</div>
                  </div>
                </div>
              </Link>

              <Link to="/examinations" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Award size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Exams</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Schedule & Hall Ticket</div>
                  </div>
                </div>
              </Link>

              <Link to="/results" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#F3E8FF', color: '#7E22CE', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FileSpreadsheet size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Results</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Download Marksheet (PDF)</div>
                  </div>
                </div>
              </Link>

              <Link to="/fees" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#FFE4E6', color: '#E11D48', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CreditCard size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Fee</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Invoices & Online Pay</div>
                  </div>
                </div>
              </Link>

              <Link to="/classroom" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#CCFBF1', color: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Digital Classroom</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Materials & Submissions</div>
                  </div>
                </div>
              </Link>

              <Link to="/leaves" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#FEF9C3', color: '#A16207', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <CalendarClock size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Leave Approvals</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Apply OD / Medical Leave</div>
                  </div>
                </div>
              </Link>

              <Link to="/reports" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#F1F5F9', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <BarChart3 size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Reports</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Download CSV Analytics</div>
                  </div>
                </div>
              </Link>

              <Link to="/announcements" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#EDE9FE', color: '#6D28D9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Megaphone size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Announcements</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Circulars & Bulletins</div>
                  </div>
                </div>
              </Link>

              <Link to="/profile" style={{ textDecoration: 'none' }}>
                <div style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer'
                }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: '#E0E7FF', color: '#3730A3', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0F172A' }}>Student Profile</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Bio, Roll No & Details</div>
                  </div>
                </div>
              </Link>
            </div>
          </div>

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
          <div className="stats-grid">
            <DashboardCard
              title="Assigned Classes"
              value={metrics.assignedClassesCount}
              subtext="Academic allocations"
              icon={BookOpen}
              color="blue"
            />
            <DashboardCard
              title="Today's Timetable"
              value={`${metrics.todayPeriodsCount} Periods`}
              subtext="Scheduled teaching"
              icon={Clock}
              color="teal"
            />
            <DashboardCard
              title="Active Homework"
              value={metrics.activeHomeworkCount}
              subtext="Pending student submission"
              icon={Award}
              color="amber"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Today's Class Schedule</div>
                <Link to="/timetable" className="btn btn-secondary btn-sm">Full Timetable</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.todayTimetable?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No classes scheduled for today.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th>Time</th>
                        <th>Class & Section</th>
                        <th>Subject</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.todayTimetable?.map((tt) => (
                        <tr key={tt.id}>
                          <td><strong>Period {tt.period_number}</strong></td>
                          <td>{tt.start_time?.slice(0, 5)} - {tt.end_time?.slice(0, 5)}</td>
                          <td>{tt.class_name} - {tt.section_name}</td>
                          <td>{tt.subject_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Assigned Sections</div>
                <Link to="/attendance" className="btn btn-teal btn-sm">Mark Attendance</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Subject</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assignments?.map((a) => (
                      <tr key={a.id}>
                        <td><strong>{a.class_name}</strong></td>
                        <td>{a.section_name}</td>
                        <td>{a.subject_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
