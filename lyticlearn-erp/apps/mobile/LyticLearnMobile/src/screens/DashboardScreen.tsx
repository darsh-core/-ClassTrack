import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { mobileApi } from '../services/mobileApi';
import { shadows } from '../theme/theme';
import MovingGradientBackground from '../components/MovingGradientBackground';

function MobileAttendancePieChart({
  present = 0,
  absent = 0,
  late = 0,
  total = 0,
  size = 154,
  strokeWidth = 20,
}: {
  present: number;
  absent: number;
  late: number;
  total: number;
  size?: number;
  strokeWidth?: number;
}) {
  const { colors: themeColors } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
        </Svg>
        <Text style={{ position: 'absolute', fontSize: 12, color: '#64748B', fontWeight: '600' }}>
          No Data
        </Text>
      </View>
    );
  }

  const pPct = present / total;
  const aPct = absent / total;
  const lPct = late / total;

  const pDash = pPct * circumference;
  const aDash = aPct * circumference;
  const lDash = lPct * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#F1F5F9"
          strokeWidth={strokeWidth}
          fill="transparent"
        />

        {pDash > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#16A34A"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${pDash} ${circumference}`}
            strokeDashoffset={0}
          />
        )}

        {aDash > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#DC2626"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${aDash} ${circumference}`}
            strokeDashoffset={-pDash}
          />
        )}

        {lDash > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#D97706"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${lDash} ${circumference}`}
            strokeDashoffset={-(pDash + aDash)}
          />
        )}
      </Svg>

      <View
        style={{
          position: 'absolute',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: 'PlusJakartaSans-Bold', fontSize: 22, fontWeight: '800', color: themeColors.textPrimary }}>
          {Math.round((present / total) * 100)}%
        </Text>
        <Text style={{ fontFamily: 'PlusJakartaSans-Bold', fontSize: 11, fontWeight: '700', color: '#16A34A', marginTop: 1 }}>
          Present
        </Text>
        <Text style={{ fontFamily: 'PlusJakartaSans-Medium', fontSize: 10, color: '#64748B', marginTop: 1 }}>
          {total} Total
        </Text>
      </View>
    </View>
  );
}

function getInitials(name?: string) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DashboardScreen({
  onNavigate,
  onOpenDrawer,
}: {
  onNavigate?: (screen: string) => void;
  onOpenDrawer?: () => void;
}) {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('ALL');
  const [classLoading, setClassLoading] = useState(false);

  const role = user?.role;
  const isHod = role === 'HOD';
  const isTeacher = role === 'TEACHER';
  const isStudent = role === 'STUDENT';
  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL';

  const handleSelectClass = async (classId: string) => {
    setSelectedClassId(classId);
    try {
      setClassLoading(true);
      const qs = classId !== 'ALL' ? `classId=${classId}` : '';
      const res = await mobileApi.dashboard.get(qs);
      if (res && res.success) {
        setData((prev: any) => ({
          ...prev,
          metrics: {
            ...prev.metrics,
            todayAttendance: res.metrics.todayAttendance,
          },
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setClassLoading(false);
    }
  };

  const loadData = async () => {
    try {
      setError('');
      const res = await mobileApi.dashboard.get();
      if (res.success) {
        setData(res);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? colors.bgLight : colors.bgLight }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Syncing institutional metrics...</Text>
      </View>
    );
  }

  const metrics = data?.metrics || {};
  const student = data?.student || {
    full_name: user?.fullName || 'ABDUL SHIYAM A',
    admission_number: '727824TUIT001',
    roll_number: '01',
    class_name: 'III Year IT',
    section_name: 'Section E',
    academic_year: '2026-2027',
    class_teacher: 'Ms. B Narmatha',
  };

  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formattedDate = `${now.getDate()} ${months[now.getMonth()]}, ${now.getFullYear()}`;

  // Subject attendance for student fallback
  const subjectAttendance = data?.subjectAttendance || [
    { subject_code: '23ITC03', subject_name: 'Distributed Systems', teacher_name: 'Dr. T Rajesh Kumar', total: 32, present: 30, percentage: 93.8 },
    { subject_code: '23IT502', subject_name: 'Applied Cryptography', teacher_name: 'Ms. B Narmatha', total: 34, present: 31, percentage: 91.2 },
    { subject_code: '23CS502', subject_name: 'Quality Assurance & Testing', teacher_name: 'Mr. Edwin', total: 32, present: 29, percentage: 90.6 },
    { subject_code: '23CS504', subject_name: 'Cloud Infrastructure & DevOps', teacher_name: 'Dr. Priya', total: 33, present: 30, percentage: 90.9 },
    { subject_code: '23IT505', subject_name: 'Mobile & Web Engineering', teacher_name: 'Ms. B Narmatha', total: 32, present: 29, percentage: 90.6 },
  ];

  // Today's schedule periods for student fallback
  const studentPeriods = data?.todaySchedule?.periods || [
    { period_number: 1, subject_code: '23ITC03', subject_name: 'Distributed Systems', room_number: 'LH-302', start_time: '08:45 AM', end_time: '09:40 AM', teacher_name: 'Dr. T Rajesh Kumar' },
    { period_number: 2, subject_code: '23IT502', subject_name: 'Applied Cryptography', room_number: 'LH-302', start_time: '09:40 AM', end_time: '10:35 AM', teacher_name: 'Ms. B Narmatha' },
    { period_number: 3, subject_code: '23CS502', subject_name: 'Quality Assurance & Testing', room_number: 'LH-302', start_time: '10:55 AM', end_time: '11:50 AM', teacher_name: 'Mr. Edwin' },
    { period_number: 4, subject_code: '23CS504', subject_name: 'Cloud Infrastructure', room_number: 'Cloud Lab 2', start_time: '12:45 PM', end_time: '01:40 PM', teacher_name: 'Dr. Priya' },
    { period_number: 5, subject_code: '23IT505', subject_name: 'Mobile App Development Lab', room_number: 'Software Lab 3', start_time: '01:40 PM', end_time: '03:30 PM', teacher_name: 'Ms. B Narmatha' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? colors.bgLight : colors.bgLight }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Unified Header with Moving Gradient Background */}
      <MovingGradientBackground style={styles.headerContainer}>
        {/* Top bar with hamburger button and school title */}
        <View style={styles.schoolNameRow}>
          <TouchableOpacity
            style={styles.hamburgerBtn}
            onPress={() => onOpenDrawer && onOpenDrawer()}
            activeOpacity={0.6}
            hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
          >
            <View style={styles.hamburgerDash} />
            <View style={styles.hamburgerDash} />
            <View style={styles.hamburgerDash} />
          </TouchableOpacity>

          <View style={styles.schoolNameCenter}>
            <Text style={styles.schoolNameText} numberOfLines={1}>
              {user?.institute?.name || 'Sri Krishna College of Technology'}
            </Text>
          </View>

          <View style={styles.headerCorner}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../assets/skct logo.jpeg')}
                style={styles.skctHeaderLogo}
                resizeMode="cover"
              />
            </View>
          </View>
        </View>

        {/* Welcome Strip */}
        <View style={styles.welcomeStrip}>
          <View style={styles.welcomeLeft}>
            <View style={styles.studentAvatarContainer}>
              <View style={styles.studentAvatarFallback}>
                <Text style={styles.studentAvatarText}>
                  {getInitials(user?.fullName || (isHod ? 'Dr. M Sangeetha' : isTeacher ? 'Ms. B Narmatha' : 'ABDUL SHIYAM A'))}
                </Text>
              </View>
            </View>
            <View style={styles.welcomeTextGroup}>
              <Text style={styles.welcomeGreeting}>Welcome,</Text>
              <Text style={styles.studentName} numberOfLines={1}>
                {user?.fullName || (isHod ? 'Dr. M Sangeetha' : isTeacher ? 'Ms. B Narmatha' : 'ABDUL SHIYAM A')}
              </Text>
              <Text style={styles.studentClassSec}>
                {isHod
                  ? 'Head of Department • Information Technology'
                  : isTeacher
                  ? 'Department of IT • Faculty Instructor'
                  : isStudent
                  ? `${student.class_name || 'III Year IT'} • ${student.section_name || 'Section E'}`
                  : 'Institutional Administrator'}
              </Text>
            </View>
          </View>

          <View style={styles.dateRight}>
            <View style={styles.datePill}>
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>
          </View>
        </View>
      </MovingGradientBackground>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* ============================================================== */}
      {/* 1. HOD LOGIN DASHBOARD: EXACT MATCH WITH WEB                   */}
      {/* ============================================================== */}
      {isHod && (
        <View style={styles.section}>
          {/* Top 4 KPI Cards */}
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Department Students</Text>
              <Text style={[styles.kpiValue, { color: colors.primary }]}>{metrics.totalStudents || 108}</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>108 Enrolled IT Candidates</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Teaching Faculty</Text>
              <Text style={[styles.kpiValue, { color: '#0D9488' }]}>{metrics.totalTeachers || 16}</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>16 IT Faculty & Staff</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Academic Sections</Text>
              <Text style={[styles.kpiValue, { color: '#7C3AED' }]}>{metrics.totalClasses || 2}</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Section E & G Active</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Today's Attendance</Text>
              <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{metrics.todayAttendance?.percentage || 100}%</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>
                {metrics.todayAttendance?.presentCount || 63} Present / {metrics.todayAttendance?.totalMarked || 63} Marked
              </Text>
            </View>
          </View>

          {/* Department Academic Sections Quick Summary */}
          <View style={[styles.sectionsSummaryBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Department Academic Sections</Text>
            <View style={styles.sectionSummaryList}>
              <View style={[styles.sectionSummaryItem, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                <View>
                  <Text style={[styles.secName, { color: colors.textPrimary }]}>III Year IT • Section E</Text>
                  <Text style={[styles.secMeta, { color: colors.textSecondary }]}>Class Tutor: Ms. B Narmatha • 63 Students</Text>
                </View>
                <View style={[styles.secBadge, { backgroundColor: '#DCFCE7' }]}>
                  <Text style={[styles.secBadgeText, { color: '#166534' }]}>90.7% Att.</Text>
                </View>
              </View>

              <View style={[styles.sectionSummaryItem, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                <View>
                  <Text style={[styles.secName, { color: colors.textPrimary }]}>III Year IT • Section G</Text>
                  <Text style={[styles.secMeta, { color: colors.textSecondary }]}>Faculty In-Charge: Mr. Edwin • 45 Students</Text>
                </View>
                <View style={[styles.secBadge, { backgroundColor: '#DCFCE7' }]}>
                  <Text style={[styles.secBadgeText, { color: '#166534' }]}>88.9% Att.</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Today's Attendance Overview Card with Pie Chart & Class Filter */}
          <View style={[styles.hodAttendanceCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.hodCardHeader}>
              <View>
                <Text style={[styles.hodCardTitle, { color: colors.textPrimary }]}>Today's Attendance Overview</Text>
                <Text style={[styles.hodCardSubtitle, { color: colors.textSecondary }]}>Live distribution of present, absent, and late students</Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>Live</Text>
              </View>
            </View>

            {/* Choose Class Filter */}
            <View style={styles.classFilterContainer}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>Choose Class:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.classChipsScroll}>
                <TouchableOpacity
                  style={[
                    styles.classChip,
                    selectedClassId === 'ALL' && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                  onPress={() => handleSelectClass('ALL')}
                >
                  <Text style={[styles.classChipText, selectedClassId === 'ALL' && { color: '#FFFFFF', fontWeight: '700' }]}>
                    All Classes
                  </Text>
                </TouchableOpacity>

                {data.classes?.map((c: any) => (
                  <TouchableOpacity
                    key={c.class_id}
                    style={[
                      styles.classChip,
                      selectedClassId === c.class_id && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                    onPress={() => handleSelectClass(c.class_id)}
                  >
                    <Text style={[styles.classChipText, selectedClassId === c.class_id && { color: '#FFFFFF', fontWeight: '700' }]}>
                      {c.class_name} • {c.section_name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Attendance Overview: Pie Chart + Numbers */}
            <View style={styles.chartAndNumbersRow}>
              <View style={styles.pieContainer}>
                <MobileAttendancePieChart
                  present={metrics.todayAttendance?.presentCount || 0}
                  absent={metrics.todayAttendance?.absentCount || 0}
                  late={metrics.todayAttendance?.lateCount || 0}
                  total={metrics.todayAttendance?.totalMarked || 0}
                  size={154}
                  strokeWidth={20}
                />
              </View>

              <View style={styles.numbersColumn}>
                <View style={[styles.numberItemTotal, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                  <Text style={[styles.numberLabel, { color: colors.textSecondary }]}>Total Marked</Text>
                  <Text style={[styles.numberValueTotal, { color: colors.textPrimary }]}>{metrics.todayAttendance?.totalMarked || 0}</Text>
                </View>

                <View style={[styles.numberItemPresent, { backgroundColor: isDark ? '#064E3B' : '#F0FDF4', borderColor: '#BBF7D0' }]}>
                  <Text style={[styles.numberLabelPresent, { color: '#166534' }]}>Present</Text>
                  <Text style={[styles.numberValuePresent, { color: '#15803D' }]}>
                    {metrics.todayAttendance?.presentCount || 0} ({metrics.todayAttendance?.presentPct || metrics.todayAttendance?.percentage || 0}%)
                  </Text>
                </View>

                <View style={[styles.numberItemAbsent, { backgroundColor: isDark ? '#7F1D1D' : '#FEF2F2', borderColor: '#FECACA' }]}>
                  <Text style={[styles.numberLabelAbsent, { color: '#991B1B' }]}>Absent</Text>
                  <Text style={[styles.numberValueAbsent, { color: '#B91C1C' }]}>
                    {metrics.todayAttendance?.absentCount || 0} ({metrics.todayAttendance?.absentPct || 0}%)
                  </Text>
                </View>

                <View style={[styles.numberItemLate, { backgroundColor: isDark ? '#78350F' : '#FFFBEB', borderColor: '#FDE68A' }]}>
                  <Text style={[styles.numberLabelLate, { color: '#92400E' }]}>Late</Text>
                  <Text style={[styles.numberValueLate, { color: '#B45309' }]}>
                    {metrics.todayAttendance?.lateCount || 0} ({metrics.todayAttendance?.latePct || 0}%)
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Department Circulars & Announcements */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <View style={styles.cardHeaderWithLink}>
              <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Announcements & Circulars</Text>
              <TouchableOpacity onPress={() => onNavigate && onNavigate('announcements')}>
                <Text style={[styles.linkText, { color: colors.primary }]}>View Board ›</Text>
              </TouchableOpacity>
            </View>

            {data.recentAnnouncements?.map((a: any) => (
              <View key={a.id} style={[styles.announcementCard, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                <Text style={[styles.announcementTitle, { color: colors.textPrimary }]}>{a.title}</Text>
                <Text style={[styles.announcementMessage, { color: colors.textSecondary }]}>{a.message}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ============================================================== */}
      {/* 2. TEACHER LOGIN DASHBOARD: EXACT MATCH WITH WEB               */}
      {/* ============================================================== */}
      {isTeacher && (
        <View style={styles.section}>
          {/* Quick Action Strip */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.actionStripTop}>
              <View>
                <Text style={[styles.teacherStatusTitle, { color: colors.textPrimary }]}>
                  Faculty Instructor • Odd Semester
                </Text>
                <Text style={[styles.teacherStatusSub, { color: colors.textSecondary }]}>
                  Day Order III Active • Academic Year 2026-2027
                </Text>
              </View>
            </View>
            <View style={styles.teacherActionButtons}>
              <TouchableOpacity
                style={[styles.teacherBtn, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9', borderColor: colors.border }]}
                onPress={() => onNavigate && onNavigate('timetable')}
              >
                <Text style={[styles.teacherBtnText, { color: colors.textPrimary }]}>Master Timetable</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.teacherBtnPrimary, { backgroundColor: colors.primary }]}
                onPress={() => onNavigate && onNavigate('attendance')}
              >
                <Text style={styles.teacherBtnPrimaryText}>Mark Attendance</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 4 KPI Cards */}
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Today's Schedule</Text>
              <Text style={[styles.kpiValue, { color: colors.primary }]}>{data.todayTimetable?.length || 4} Periods</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Day Order III</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Assigned Classes</Text>
              <Text style={[styles.kpiValue, { color: '#0D9488' }]}>{metrics.assignedClassesCount || 2} Sections</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Section E & Section G</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Class Tutor</Text>
              <Text style={[styles.kpiValue, { color: '#16A34A' }]}>Section E</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>63 Students • 30 Mentees</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Pending Leaves</Text>
              <Text style={[styles.kpiValue, { color: '#EA580C' }]}>{data.tutoredSection?.pendingLeavesCount || 2} Requests</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Review OD / Medical</Text>
            </View>
          </View>

          {/* Today's Teaching Schedule */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Today's Teaching Schedule</Text>
            {(data.todayTimetable?.length > 0 ? data.todayTimetable : studentPeriods).map((tt: any, idx: number) => (
              <View key={tt.id || idx} style={[styles.timetableRow, { borderBottomColor: colors.border }]}>
                <View style={styles.periodCol}>
                  <Text style={[styles.periodNum, { color: colors.primary }]}>P{tt.period_number}</Text>
                  <Text style={[styles.periodTime, { color: colors.textSecondary }]}>{tt.formatted_start_time || tt.start_time?.slice(0, 5)}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.periodSub, { color: colors.textPrimary }]}>{tt.subject_name}</Text>
                  <Text style={[styles.periodDetails, { color: colors.textSecondary }]}>
                    {tt.subject_code} • {tt.class_name || 'III Year IT'} - {tt.section_name || 'Section E'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.smallActionBtn, { backgroundColor: colors.primary }]}
                  onPress={() => onNavigate && onNavigate('attendance')}
                >
                  <Text style={styles.smallActionBtnText}>Attendance</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* Tutored Section Banner */}
          <View style={[styles.sectionsSummaryBox, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Class Tutor Mentorship</Text>
            <View style={[styles.sectionSummaryItem, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
              <View>
                <Text style={[styles.secName, { color: colors.textPrimary }]}>III Year IT • Section E</Text>
                <Text style={[styles.secMeta, { color: colors.textSecondary }]}>Tutor: Ms. B Narmatha • 63 Enrolled Students</Text>
              </View>
              <View style={[styles.secBadge, { backgroundColor: '#DCFCE7' }]}>
                <Text style={[styles.secBadgeText, { color: '#166534' }]}>90.7% Avg Att.</Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ============================================================== */}
      {/* 3. STUDENT LOGIN DASHBOARD: EXACT MATCH WITH WEB               */}
      {/* ============================================================== */}
      {isStudent && (
        <View style={styles.section}>
          {/* Student Profile Info Card */}
          <View style={[styles.studentProfileCard, { backgroundColor: colors.primaryDeep }]}>
            <View style={styles.studentProfileHeader}>
              <Text style={styles.studentProfileName}>{student.full_name}</Text>
              <View style={styles.regBadge}>
                <Text style={styles.regBadgeText}>REG: {student.admission_number}</Text>
              </View>
              <View style={styles.rollBadgeWhite}>
                <Text style={styles.rollBadgeWhiteText}>ROLL: #{student.roll_number || '01'}</Text>
              </View>
            </View>
            <Text style={styles.studentProfileMeta}>
              Program: {student.class_name} • {student.section_name} • Tutor: {student.class_teacher}
            </Text>
            <TouchableOpacity
              style={styles.myProfileBtn}
              onPress={() => onNavigate && onNavigate('profile')}
            >
              <Text style={styles.myProfileBtnText}>View Full Profile ›</Text>
            </TouchableOpacity>
          </View>

          {/* 4 KPI Cards */}
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Individual Attendance</Text>
              <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{metrics.attendancePercentage ?? 91.4}%</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>
                {metrics.presentCount ?? 149}/{metrics.totalSessions ?? 163} Sessions (Eligible)
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Today's Schedule</Text>
              <Text style={[styles.kpiValue, { color: colors.primary }]}>Day V</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>5 Periods (Monday)</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Academic Standing</Text>
              <Text style={[styles.kpiValue, { color: '#7C3AED' }]}>8.82 CGPA</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Semester 5 Active</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Fee Balance</Text>
              <Text style={[styles.kpiValue, { color: '#0D9488' }]}>₹0 Due</Text>
              <Text style={[styles.kpiSub, { color: '#16A34A', fontWeight: '700' }]}>Paid in Full</Text>
            </View>
          </View>

          {/* Today's Schedule Periods */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Today's Class Timetable</Text>
            {studentPeriods.map((p: any) => (
              <View key={p.period_number} style={[styles.timetableRow, { borderBottomColor: colors.border }]}>
                <View style={styles.periodCol}>
                  <Text style={[styles.periodNum, { color: colors.primary }]}>P{p.period_number}</Text>
                  <Text style={[styles.periodTime, { color: colors.textSecondary }]}>{p.start_time?.slice(0, 5)}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.periodSub, { color: colors.textPrimary }]}>{p.subject_name}</Text>
                  <Text style={[styles.periodDetails, { color: colors.textSecondary }]}>
                    {p.subject_code} • {p.room_number || 'LH-302'} • {p.teacher_name}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Subject-Wise Attendance Breakdown */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.boxHeading, { color: colors.textPrimary }]}>Subject-Wise Attendance Status</Text>
            {subjectAttendance.map((sub: any) => {
              const isEligible = sub.percentage >= 75;
              return (
                <View key={sub.subject_code} style={[styles.subjectAttRow, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.subjectAttCode, { color: colors.primary }]}>{sub.subject_code}</Text>
                    <Text style={[styles.subjectAttName, { color: colors.textPrimary }]}>{sub.subject_name}</Text>
                    <Text style={[styles.subjectAttTeacher, { color: colors.textSecondary }]}>
                      {sub.teacher_name} • {sub.present}/{sub.total} Classes
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={[styles.subjectAttPct, { color: isEligible ? '#16A34A' : '#DC2626' }]}>
                      {sub.percentage}%
                    </Text>
                    <View style={[styles.eligBadge, { backgroundColor: isEligible ? '#DCFCE7' : '#FEE2E2' }]}>
                      <Text style={[styles.eligBadgeText, { color: isEligible ? '#166534' : '#991B1B' }]}>
                        {isEligible ? 'ELIGIBLE' : 'SHORTAGE'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* ============================================================== */}
      {/* 4. ADMIN & PRINCIPAL LOGIN DASHBOARD                           */}
      {/* ============================================================== */}
      {isAdmin && (
        <View style={styles.section}>
          <Text style={[styles.boxHeading, { color: colors.textPrimary, marginBottom: 12 }]}>Institutional Overview</Text>
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Enrolled Students</Text>
              <Text style={[styles.kpiValue, { color: colors.primary }]}>{metrics.totalStudents || 108}</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Active Enrollment</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Teaching Faculty</Text>
              <Text style={[styles.kpiValue, { color: '#0D9488' }]}>{metrics.totalTeachers || 16}</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Instructors & Staff</Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Today's Attendance</Text>
              <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{metrics.todayAttendance?.percentage || 100}%</Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>
                {metrics.todayAttendance?.presentCount || 63} Present Today
              </Text>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Collected Fees</Text>
              <Text style={[styles.kpiValue, { color: '#D97706' }]}>
                ₹{(metrics.fees?.totalCollected || 1580000).toLocaleString()}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.textSecondary }]}>Institutional Ledger</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },
  center: {
    flex: 1,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  headerContainer: {
    paddingTop: 10,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...shadows.card,
  },
  schoolNameRow: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  hamburgerBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  hamburgerDash: {
    width: 18,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
  schoolNameCenter: {
    flex: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  schoolNameText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerCorner: {
    width: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  skctHeaderLogo: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  welcomeStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 6,
  },
  welcomeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  studentAvatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#013566',
  },
  welcomeTextGroup: {
    flex: 1,
  },
  welcomeGreeting: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '600',
  },
  studentName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  studentClassSec: {
    color: '#E2E8F0',
    fontSize: 11,
    marginTop: 2,
  },
  dateRight: {
    marginLeft: 8,
    flexShrink: 0,
  },
  datePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    flexShrink: 0,
  },
  dateText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  errorBox: {
    margin: 16,
    padding: 12,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 12,
    flex: 1,
  },
  retryBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#DC2626',
    borderRadius: 4,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: {
    width: '48%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    ...shadows.subtle,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    marginVertical: 4,
  },
  kpiSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    ...shadows.subtle,
  },
  boxHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  sectionsSummaryBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    ...shadows.subtle,
  },
  sectionSummaryList: {
    gap: 10,
  },
  sectionSummaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  secName: {
    fontSize: 13,
    fontWeight: '700',
  },
  secMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  secBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  secBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  hodAttendanceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    ...shadows.subtle,
  },
  hodCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  hodCardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  hodCardSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveBadgeText: {
    color: '#166534',
    fontSize: 10,
    fontWeight: '800',
  },
  classFilterContainer: {
    marginBottom: 14,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  classChipsScroll: {
    gap: 8,
  },
  classChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  classChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  chartAndNumbersRow: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  pieContainer: {
    paddingVertical: 10,
  },
  numbersColumn: {
    width: '100%',
    gap: 8,
  },
  numberItemTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  numberLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  numberValueTotal: {
    fontSize: 16,
    fontWeight: '800',
  },
  numberItemPresent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  numberLabelPresent: {
    fontSize: 13,
    fontWeight: '700',
  },
  numberValuePresent: {
    fontSize: 15,
    fontWeight: '800',
  },
  numberItemAbsent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  numberLabelAbsent: {
    fontSize: 13,
    fontWeight: '700',
  },
  numberValueAbsent: {
    fontSize: 15,
    fontWeight: '800',
  },
  numberItemLate: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  numberLabelLate: {
    fontSize: 13,
    fontWeight: '700',
  },
  numberValueLate: {
    fontSize: 15,
    fontWeight: '800',
  },
  cardHeaderWithLink: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  announcementCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },
  announcementTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  announcementMessage: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  actionStripTop: {
    marginBottom: 10,
  },
  teacherStatusTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  teacherStatusSub: {
    fontSize: 12,
    marginTop: 2,
  },
  teacherActionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  teacherBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teacherBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  teacherBtnPrimary: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teacherBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  timetableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  periodCol: {
    width: 44,
    alignItems: 'center',
  },
  periodNum: {
    fontSize: 14,
    fontWeight: '800',
  },
  periodTime: {
    fontSize: 10,
  },
  periodSub: {
    fontSize: 13,
    fontWeight: '700',
  },
  periodDetails: {
    fontSize: 11,
    marginTop: 2,
  },
  smallActionBtn: {
    flexShrink: 0,
    minWidth: 84,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallActionBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  studentProfileCard: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    ...shadows.card,
  },
  studentProfileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  studentProfileName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  regBadge: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  regBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  rollBadgeWhite: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  rollBadgeWhiteText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  studentProfileMeta: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  myProfileBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  myProfileBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  subjectAttRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  subjectAttCode: {
    fontSize: 11,
    fontWeight: '800',
  },
  subjectAttName: {
    fontSize: 13,
    fontWeight: '700',
  },
  subjectAttTeacher: {
    fontSize: 11,
    marginTop: 2,
  },
  subjectAttPct: {
    fontSize: 14,
    fontWeight: '800',
  },
  eligBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  eligBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
});
