import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import {
  User,
  GraduationCap,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Award,
  ShieldCheck,
  BookOpen,
  Users,
  CheckCircle2,
  Clock,
  FileText,
  FileSpreadsheet,
  Building,
  Briefcase,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Sparkles,
  ClipboardList,
  Star,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import skctLogo from '../assets/skct_logo.jpeg';

export default function TeacherProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentSection = searchParams.get('section');

  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTeacherProfile() {
      try {
        setLoading(true);
        setError('');
        let res;
        if (id && id !== 'me') {
          res = await api.teachers.getById(id);
        } else {
          res = await api.teachers.getMyProfile();
        }

        if (res && res.success && res.teacher) {
          setTeacher(res.teacher);
        } else {
          setError(res?.message || 'Failed to load faculty dossier.');
        }
      } catch (err) {
        setError(err.message || 'Error communicating with server.');
      } finally {
        setLoading(false);
      }
    }

    loadTeacherProfile();
  }, [id]);

  if (loading) return <LoadingSpinner message="Retrieving institutional faculty dossier..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!teacher) return null;

  const initials = teacher.full_name
    ? teacher.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'FC';

  const isTutor = !!teacher.tutoredSection;
  const tutorSectionName = teacher.tutoredSection ? teacher.tutoredSection.sectionName : 'Section E';
  const coursesCount = teacher.assignments?.length || 2;
  const timetableCount = teacher.timetable?.length || 7;
  const researchCount = (teacher.researchPublications?.length || 0) + (teacher.patents?.length || 0) || 4;

  // The 7 Apple-style menu items as requested by the user
  const menuItems = [
    {
      id: 'courses',
      label: 'Teaching Load & Courses',
      badge: `${coursesCount}`,
      badgeType: 'count',
      icon: BookOpen,
      iconColor: '#2563EB',
      iconBg: '#EFF6FF',
      description: 'Active course allocations, syllabus coverage & lab batches'
    },
    {
      id: 'tutorship',
      label: `Class Tutor (${tutorSectionName})`,
      badge: 'Tutor',
      badgeType: 'tutor',
      icon: Users,
      iconColor: '#D97706',
      iconBg: '#FEF3C7',
      description: 'Student ward mentorship, attendance tracking & leave approvals'
    },
    {
      id: 'timetable',
      label: 'Weekly Schedule',
      badge: `${timetableCount}`,
      badgeType: 'count',
      icon: Clock,
      iconColor: '#059669',
      iconBg: '#ECFDF5',
      description: '6-Day Order autonomous classroom & laboratory timetable'
    },
    {
      id: 'research',
      label: 'Research, Papers & Patents',
      badge: `${researchCount}`,
      badgeType: 'count',
      icon: FileText,
      iconColor: '#7C3AED',
      iconBg: '#F5F3FF',
      description: 'Peer-reviewed Scopus/SCI journals, IPR patents & research grants'
    },
    {
      id: 'qualifications',
      label: 'Qualifications & FDPs',
      badge: null,
      icon: GraduationCap,
      iconColor: '#0284C7',
      iconBg: '#E0F2FE',
      description: 'Undergraduate, post-graduate degrees & certifications'
    },
    {
      id: 'institutional',
      label: 'Institutional Roles',
      badge: null,
      icon: Building,
      iconColor: '#EA580C',
      iconBg: '#FFEDD5',
      description: 'Board of Studies, NBA coordination & autonomous committees'
    },
    {
      id: 'contact',
      label: 'Cabin & Consultation',
      badge: null,
      icon: MapPin,
      iconColor: '#DC2626',
      iconBg: '#FEE2E2',
      description: 'Faculty room, intercom extension & student office hours'
    }
  ];

  const currentItem = menuItems.find((item) => item.id === currentSection);

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* =========================================================================
          VIEW 1: DEDICATED SEPARATE PAGE (WHEN A SECTION IS CLICKED)
          ========================================================================= */}
      {currentSection && currentItem ? (
        <div>
          {/* Top Bar: Back to Profile Button & Breadcrumb */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <button
              onClick={() => setSearchParams({})}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--bg-card)',
                border: '1.5px solid #E2E8F0',
                color: 'var(--text-primary)',
                padding: '9px 18px',
                borderRadius: '12px',
                fontWeight: '700',
                fontSize: '13.5px',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.18s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                e.currentTarget.style.borderColor = 'var(--border-input)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-card)';
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
            >
              <ChevronLeft size={18} color="#2563EB" />
              <span>Back to Faculty Profile</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#64748B' }}>
              <span style={{ cursor: 'pointer', color: '#2563EB', fontWeight: '600' }} onClick={() => setSearchParams({})}>
                Faculty Profile
              </span>
              <span>/</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '800' }}>{currentItem.label}</span>
            </div>
          </div>

          {/* Compact Faculty Context Strip */}
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1.5px solid #E2E8F0',
              padding: '16px 22px',
              marginBottom: '24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: '900',
                  boxShadow: '0 4px 10px rgba(37,99,235,0.2)'
                }}
              >
                {initials}
              </div>
              <div>
                <div style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {teacher.full_name}
                </div>
                <div style={{ fontSize: '12.5px', color: '#64748B' }}>
                  {teacher.designation || 'Assistant Professor'} • Department of {teacher.department || 'Information Technology'} ({teacher.employee_number || 'SKCT-FAC-IT-07'})
                </div>
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: currentItem.iconBg, color: currentItem.iconColor, padding: '6px 14px', borderRadius: '20px', fontWeight: '800', fontSize: '12.5px' }}>
              <currentItem.icon size={16} />
              <span>{currentItem.label}</span>
            </div>
          </div>

          {/* SECTION 1: TEACHING LOAD & COURSES */}
          {currentSection === 'courses' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                    Active Course Allocations (Semester V • Academic Year 2026–2027)
                  </h3>
                  <p style={{ color: '#64748B', fontSize: '13px', margin: '3px 0 0' }}>
                    Courses configured in the Autonomous Academic Regulations R2023 with verified syllabus progress
                  </p>
                </div>
                <Link to="/attendance" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                  Mark Attendance →
                </Link>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {teacher.assignments?.map((course) => (
                  <div
                    key={course.id}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '16px',
                      border: '1.5px solid #E2E8F0',
                      padding: '24px',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '800', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: '6px', border: '1px solid rgba(0, 106, 204, 0.3)' }}>
                            {course.subject_code}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: '700', backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '6px' }}>
                            {course.type || 'Core Theory'}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: '700', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', padding: '2px 8px', borderRadius: '6px' }}>
                            {course.credits || 3} Credits
                          </span>
                        </div>

                        <h4 style={{ fontSize: '19px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                          {course.subject_name}
                        </h4>

                        <div style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          {course.class_name} • <strong style={{ color: 'var(--text-primary)' }}>{course.section_name}</strong> ({course.enrolledCount} Students Enrolled)
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link to="/attendance" className="btn btn-secondary btn-sm" style={{ fontSize: '12px', fontWeight: '700' }}>
                          Attendance Logs
                        </Link>
                        <Link to="/classroom" className="btn btn-primary btn-sm" style={{ fontSize: '12px', fontWeight: '700' }}>
                          Digital Classroom
                        </Link>
                      </div>
                    </div>

                    <div style={{ backgroundColor: 'var(--bg-subtle)', borderRadius: '12px', padding: '16px 20px', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px' }}>
                        <span style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>
                          📖 Syllabus Coverage: <strong style={{ color: 'var(--text-primary)' }}>{course.currentUnit || 'Unit IV Ongoing'}</strong>
                        </span>
                        <span style={{ fontWeight: '800', color: '#15803D' }}>
                          {course.syllabusCompletion || 85}% Covered
                        </span>
                      </div>
                      <div style={{ width: '100%', height: '8px', backgroundColor: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${course.syllabusCompletion || 85}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #38BDF8 0%, #2563EB 100%)',
                            borderRadius: '9999px'
                          }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginTop: '14px', fontSize: '12.5px', color: '#64748B' }}>
                        <div>⏱️ Weekly Periods: <strong style={{ color: 'var(--text-primary)' }}>{course.weeklyPeriodsCount || 5} Periods / Wk</strong></div>
                        <div>✅ Attendance Compliance: <strong style={{ color: '#15803D' }}>100% On-Time</strong></div>
                        <div>📝 Assessment Status: <strong style={{ color: 'var(--text-primary)' }}>IAT 1 & 2 Completed</strong></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 2: CLASS TUTOR & MENTORSHIP */}
          {currentSection === 'tutorship' && (
            <div>
              {isTutor ? (
                <div>
                  <div
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '16px',
                      border: '1.5px solid #FCD34D',
                      padding: '24px',
                      marginBottom: '20px',
                      boxShadow: '0 4px 14px rgba(245, 158, 11, 0.08)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                      <div>
                        <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '11.5px', fontWeight: '800', padding: '3px 10px', borderRadius: '6px' }}>
                          OFFICIAL CLASS TUTORSHIP
                        </span>
                        <h3 style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)', margin: '6px 0 2px' }}>
                          {teacher.tutoredSection.className} • {teacher.tutoredSection.sectionName}
                        </h3>
                        <p style={{ color: '#64748B', fontSize: '13px', margin: 0 }}>
                          Primary academic mentor, attendance monitor, and student leave recommending authority
                        </p>
                      </div>

                      <Link to="/leaves" className="btn btn-primary btn-sm" style={{ fontWeight: '700' }}>
                        Manage Ward Leaves ({teacher.tutoredSection.pendingLeaves?.length || 0} Pending)
                      </Link>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                      <div style={{ padding: '14px 16px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>TOTAL CLASS STRENGTH</div>
                        <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', marginTop: '2px' }}>
                          {teacher.tutoredSection.totalStudents} Students
                        </div>
                      </div>
                      <div style={{ padding: '14px 16px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>CLASS AVERAGE ATTENDANCE</div>
                        <div style={{ fontSize: '22px', fontWeight: '900', color: '#15803D', marginTop: '2px' }}>
                          {teacher.tutoredSection.averageAttendanceRate}%
                        </div>
                      </div>
                      <div style={{ padding: '14px 16px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>COUNSELING SESSIONS HELD</div>
                        <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--brand-l20)', marginTop: '2px' }}>
                          8 Tutor-Ward Meets
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mentee Wards List Table */}
                  <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid var(--border-color)', padding: '22px', marginBottom: '22px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h4 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                        👥 Assigned Student Mentees (Wards Roster)
                      </h4>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Showing first {teacher.tutoredSection.mentees?.length || 30} wards
                      </span>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1.5px solid var(--border-color)', color: 'var(--text-secondary)', fontWeight: '800', fontSize: '11.5px', textTransform: 'uppercase' }}>
                            <th style={{ padding: '10px 14px' }}>Roll / Reg No</th>
                            <th style={{ padding: '10px 14px' }}>Student Name</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>Attendance</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center' }}>CGPA</th>
                            <th style={{ padding: '10px 14px' }}>Counselor Standing</th>
                            <th style={{ padding: '10px 14px', textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {teacher.tutoredSection.mentees?.map((m) => (
                            <tr key={m.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: '12px 14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                                <div>{m.admission_number || '727824TUIT001'}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Roll: {m.roll_number || '01'}</div>
                              </td>
                              <td style={{ padding: '12px 14px', fontWeight: '800', color: 'var(--brand-l20)' }}>
                                {m.full_name}
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                <span style={{ fontWeight: '800', color: m.attendanceRate >= 90 ? '#15803D' : '#D97706' }}>
                                  {m.attendanceRate}%
                                </span>
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: '800' }}>
                                {m.cgpa}
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                <span style={{ fontSize: '11px', fontWeight: '800', backgroundColor: '#F0FDF4', color: '#166534', padding: '2px 8px', borderRadius: '4px' }}>
                                  {m.mentoringStatus}
                                </span>
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                <Link to="/attendance" className="btn btn-secondary btn-sm" style={{ fontSize: '11px', padding: '3px 8px' }}>
                                  View Logs
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '36px', textAlign: 'center' }}>
                  <Users size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
                  <h4 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                    Department Mentorship Portfolio
                  </h4>
                  <p style={{ color: '#64748B', fontSize: '13.5px', maxWidth: '480px', margin: '8px auto 0' }}>
                    This faculty member provides departmental student counseling, career guidance, and academic mentorship for assigned engineering candidates.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: WEEKLY SCHEDULE */}
          {currentSection === 'timetable' && (
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                    🗓️ Weekly Teaching Timetable Schedule
                  </h3>
                  <p style={{ color: '#64748B', fontSize: '13px', margin: '3px 0 0' }}>
                    Autonomous 6-Day Order system lecture and laboratory schedule
                  </p>
                </div>
                <Link to="/timetable" className="btn btn-secondary btn-sm" style={{ fontWeight: '700' }}>
                  Master Department Timetable →
                </Link>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1.5px solid var(--border-color)', color: 'var(--text-secondary)', fontWeight: '800', fontSize: '11.5px', textTransform: 'uppercase' }}>
                      <th style={{ padding: '12px 14px' }}>Day Order</th>
                      <th style={{ padding: '12px 14px' }}>Period</th>
                      <th style={{ padding: '12px 14px' }}>Room / Venue</th>
                      <th style={{ padding: '12px 14px' }}>Course Code & Title</th>
                      <th style={{ padding: '12px 14px' }}>Section</th>
                      <th style={{ padding: '12px 14px' }}>Session Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacher.timetable?.map((te, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
                        <td style={{ padding: '12px 14px', fontWeight: '900', color: 'var(--brand-l20)' }}>
                          Day Order {te.day_order}
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          Period {te.period_number}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700', fontSize: '12px' }}>
                            {te.room_name}
                          </span>
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          <div>{te.subject_name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Code: {te.subject_code}</div>
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                          {te.section_name}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: '700', color: te.room_name?.toLowerCase().includes('lab') ? '#059669' : '#818CF8' }}>
                            {te.room_name?.toLowerCase().includes('lab') ? '🧪 Practical Lab' : '📖 Lecture Theory'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: RESEARCH, PAPERS & PATENTS */}
          {currentSection === 'research' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid var(--border-color)', padding: '24px' }}>
                <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                  📚 Peer-Reviewed Journal Papers (Scopus / SCI / Web of Science)
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {teacher.researchPublications?.map((pub, idx) => (
                    <div key={idx} style={{ padding: '16px 18px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontSize: '11.5px', fontWeight: '800', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: '4px' }}>
                          {pub.indexing} • Year {pub.year}
                        </span>
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '700' }}>
                          ⭐ {pub.citations} Citations
                        </span>
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                        "{pub.title}"
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>
                        Published in: <strong>{pub.journal}</strong>
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '4px' }}>
                        DOI: <code style={{ backgroundColor: '#E2E8F0', padding: '1px 5px', borderRadius: '3px' }}>{pub.doi}</code>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '24px' }}>
                <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                  💡 Intellectual Property & Patents
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {teacher.patents?.map((pat, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderRadius: '12px', backgroundColor: '#FEF3C7', border: '1px solid #FDE68A' }}>
                      <div>
                        <span style={{ fontSize: '11px', fontWeight: '800', backgroundColor: '#B45309', color: '#FFFFFF', padding: '2px 7px', borderRadius: '4px' }}>
                          {pat.status.toUpperCase()}
                        </span>
                        <div style={{ fontSize: '14.5px', fontWeight: '800', color: '#92400E', marginTop: '4px' }}>
                          {pat.title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#B45309', marginTop: '2px' }}>
                          App No: <strong>{pat.appNo}</strong> • {pat.office}
                        </div>
                      </div>
                      <Award size={26} color="#D97706" />
                    </div>
                  ))}
                </div>
              </div>

              {teacher.fundedProjects?.length > 0 && (
                <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '24px' }}>
                  <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                    💰 Sponsored Research Grants & Funded Projects
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {teacher.fundedProjects.map((proj, idx) => (
                      <div key={idx} style={{ padding: '16px 18px', borderRadius: '12px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '800', color: '#166534' }}>{proj.agency}</span>
                          <span style={{ fontSize: '13px', fontWeight: '900', color: '#15803D' }}>{proj.grantAmount}</span>
                        </div>
                        <div style={{ fontSize: '14.5px', fontWeight: '800', color: '#14532D' }}>{proj.title}</div>
                        <div style={{ fontSize: '12.5px', color: '#16A34A', marginTop: '4px' }}>Role: <strong>{proj.role}</strong> • Duration: {proj.duration}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: QUALIFICATIONS & FDPS */}
          {currentSection === 'qualifications' && (
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '26px' }}>
              <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 18px' }}>
                🎓 Academic Qualifications & Higher Education
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {teacher.qualifications?.map((deg, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: '800' }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1, paddingBottom: '16px', borderBottom: idx === teacher.qualifications.length - 1 ? 'none' : '1px solid #F1F5F9' }}>
                      <div style={{ fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {deg.degree}
                      </div>
                      <div style={{ fontSize: '13px', color: '#2563EB', fontWeight: '700', marginTop: '2px' }}>
                        {deg.institution} (Conferred Year {deg.year})
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '4px' }}>
                        Specialization / Classification: <strong>{deg.specialization}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '26px', paddingTop: '20px', borderTop: '1.5px solid #E2E8F0' }}>
                <h4 style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 12px' }}>
                  🔬 Research Specializations & Domains
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {teacher.specializations?.map((spec, idx) => (
                    <span
                      key={idx}
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '700',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: INSTITUTIONAL ROLES */}
          {currentSection === 'institutional' && (
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid var(--border-color)', padding: '26px' }}>
              <h3 style={{ fontSize: '17.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                🏛️ Institutional Responsibilities & Committee Appointments
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {teacher.institutionalRoles?.map((role, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      padding: '16px 20px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Award size={17} />
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {role}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 7: CABIN & CONSULTATION */}
          {currentSection === 'contact' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '26px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                  📍 Campus Cabin & Working Location
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13.5px' }}>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Faculty Room / Cabin</div>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '2px' }}>{teacher.cabin}</div>
                  </div>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Department</div>
                    <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>Department of {teacher.department || 'Information Technology'}</div>
                  </div>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Campus Address</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>Sri Krishna College of Technology, Kovaipudur, Coimbatore - 641 042</div>
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1.5px solid #E2E8F0', padding: '26px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 16px' }}>
                  ⏱️ Student Consultation & Office Hours
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13.5px' }}>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Official Office Hours</div>
                    <div style={{ fontSize: '15.5px', fontWeight: '800', color: '#15803D', marginTop: '2px' }}>{teacher.consultationHours}</div>
                  </div>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Intercom Extension</div>
                    <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>Ext: {teacher.intercom || '208'}</div>
                  </div>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Official Mobile Phone</div>
                    <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>{teacher.phone || '9842200007'}</div>
                  </div>
                  <div>
                    <div style={{ color: '#64748B', fontWeight: '600' }}>Institutional Email ID</div>
                    <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#2563EB', marginTop: '2px' }}>{teacher.email}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =========================================================================
           VIEW 2: ROOT PROFILE VIEW (APPLE-STYLE GROUPED MENU LIST)
           ========================================================================= */
        <div>
          {/* Page Title & Breadcrumb */}
          <div style={{ marginBottom: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B', marginBottom: '4px' }}>
                <Link to="/dashboard" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: '600' }}>Dashboard</Link>
                <span>/</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: '700' }}>Faculty Profile Dossier</span>
              </div>
              <h1 style={{ fontSize: '24px', fontWeight: '900', color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                Faculty Profile & Academic Portfolio
              </h1>
              <p style={{ color: '#64748B', fontSize: '13.5px', marginTop: '4px' }}>
                Sri Krishna College of Technology (Autonomous) • Department of {teacher.department || 'Information Technology'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => window.print()}
                className="btn btn-secondary btn-sm"
                style={{ fontWeight: '700', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={15} /> Print Portfolio
              </button>
              <button
                onClick={() => setSearchParams({ section: 'timetable' })}
                className="btn btn-primary btn-sm"
                style={{ fontWeight: '700', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Clock size={15} /> View Schedule
              </button>
            </div>
          </div>

          {/* Clean Faculty Identity Card Banner (WITHOUT CAMPUS CONTACT & CABIN PILL) */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #1D4ED8 100%)',
              color: '#FFFFFF',
              borderRadius: '20px',
              padding: '28px 32px',
              marginBottom: '26px',
              boxShadow: '0 12px 30px -4px rgba(30, 58, 138, 0.28)',
              position: 'relative',
              overflow: 'hidden',
              border: '1.5px solid rgba(255, 255, 255, 0.15)'
            }}
          >
            {/* Background decorative glow */}
            <div style={{ position: 'absolute', top: '-60px', right: '-60px', width: '240px', height: '240px', background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: '-40px', left: '20%', width: '180px', height: '180px', background: 'radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%)', pointerEvents: 'none' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
              {/* Faculty Photo Avatar */}
              <div
                style={{
                  width: '94px',
                  height: '94px',
                  borderRadius: '22px',
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.05) 100%)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '34px',
                  fontWeight: '900',
                  border: '2.5px solid rgba(255, 255, 255, 0.4)',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.5)',
                  flexShrink: 0
                }}
              >
                {initials}
              </div>

              {/* Core Faculty Identity Details */}
              <div style={{ flex: 1, minWidth: '260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  <span
                    style={{
                      backgroundColor: 'rgba(56, 189, 248, 0.22)',
                      color: '#7DD3FC',
                      border: '1px solid rgba(56, 189, 248, 0.45)',
                      padding: '3px 10px',
                      borderRadius: '20px',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <ShieldCheck size={13} /> {teacher.employee_number || 'SKCT-FAC-IT-07'}
                  </span>
                  <span
                    style={{
                      backgroundColor: 'rgba(34, 197, 94, 0.22)',
                      color: '#86EFAC',
                      border: '1px solid rgba(34, 197, 94, 0.45)',
                      padding: '3px 10px',
                      borderRadius: '20px',
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <CheckCircle2 size={13} /> Regular Full-Time Faculty
                  </span>
                  {isTutor && (
                    <span
                      style={{
                        backgroundColor: 'rgba(245, 158, 11, 0.25)',
                        color: '#FDE68A',
                        border: '1px solid rgba(245, 158, 11, 0.5)',
                        padding: '3px 10px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: '800',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <Award size={13} /> Class Tutor • {tutorSectionName}
                    </span>
                  )}
                </div>

                <h2 style={{ fontSize: '26px', fontWeight: '900', margin: 0, letterSpacing: '-0.01em', textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                  {teacher.full_name}
                </h2>
                <div style={{ fontSize: '15px', color: '#93C5FD', fontWeight: '700', marginTop: '4px' }}>
                  {teacher.designation || 'Assistant Professor & Class Tutor'}
                </div>

                {/* Department & Qualifications */}
                <div style={{ fontSize: '12.5px', color: '#E2E8F0', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <span>🏛️ Department of {teacher.department || 'Information Technology'}</span>
                  <span>•</span>
                  <span>🎓 {teacher.qualifications?.[0]?.degree || 'M.E. in Software Engineering'}</span>
                  <span>•</span>
                  <span>⏳ {teacher.experience || '8+ Years Teaching, Mentorship & Student Development'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* =========================================================================
              APPLE-STYLE GROUPED MENU LIST (MATCHING SCREENSHOT)
              ========================================================================= */}
          <div style={{ marginBottom: '10px' }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: '800',
                color: '#64748B',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '10px',
                paddingLeft: '4px'
              }}
            >
              Academic Portfolio & Dossier
            </div>

            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderRadius: '18px',
                border: '1.5px solid #E2E8F0',
                boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.04)',
                overflow: 'hidden'
              }}
            >
              {menuItems.map((item, idx) => {
                const Icon = item.icon;
                const isLast = idx === menuItems.length - 1;

                return (
                  <div
                    key={item.id}
                    onClick={() => setSearchParams({ section: item.id })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '17px 22px',
                      borderBottom: isLast ? 'none' : '1px solid #F1F5F9',
                      cursor: 'pointer',
                      transition: 'all 0.16s ease',
                      backgroundColor: 'var(--bg-card)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-card)';
                    }}
                  >
                    {/* Left: Icon & Label */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          backgroundColor: item.iconBg,
                          color: item.iconColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <Icon size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '1px' }}>
                          {item.description}
                        </div>
                      </div>
                    </div>

                    {/* Right: Badge / Count & Chevron */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {item.badge && item.badgeType === 'count' && (
                        <span
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                            fontSize: '13px',
                            fontWeight: '800',
                            padding: '3px 10px',
                            borderRadius: '12px',
                            border: '1px solid var(--border-color)',
                            minWidth: '24px',
                            textAlign: 'center'
                          }}
                        >
                          {item.badge}
                        </span>
                      )}

                      {item.badge && item.badgeType === 'tutor' && (
                        <span
                          style={{
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            fontSize: '12px',
                            fontWeight: '800',
                            padding: '3px 10px',
                            borderRadius: '12px',
                            border: '1px solid #FDE68A'
                          }}
                        >
                          {item.badge}
                        </span>
                      )}

                      <ChevronRight size={19} color="#94A3B8" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
