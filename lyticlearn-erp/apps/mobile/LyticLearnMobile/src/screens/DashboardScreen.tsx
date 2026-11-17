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
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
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
        <Text style={{ fontFamily: 'PlusJakartaSans-Bold', fontSize: 22, fontWeight: '800', color: '#0F172A' }}>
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
  if (!name) return 'DB';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatClassSec(className?: string, sectionName?: string) {
  const c = className || 'Class 10';
  const s = sectionName || 'Section A';
  return `${c} • ${s}`;
}

export default function DashboardScreen({
  onNavigate,
  onOpenDrawer,
}: {
  onNavigate?: (screen: string) => void;
  onOpenDrawer?: () => void;
}) {
  const { user, logout } = useAuth();
  const [data, setData] = useState<any>(null);
  const [activeStudent, setActiveStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('ALL');
  const [classLoading, setClassLoading] = useState(false);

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
        if (res.children && res.children.length > 0) {
          setActiveStudent(res.children[0]);
        } else {
          try {
            const studentRes = await mobileApi.students.getAll();
            if (studentRes.success && studentRes.students && studentRes.students.length > 0) {
              const darshini = studentRes.students.find((s: any) =>
                s.full_name?.toLowerCase().includes('darshini')
              );
              setActiveStudent(darshini || studentRes.students[0]);
            }
          } catch {
            // Keep default student
          }
        }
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
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Syncing institutional metrics...</Text>
      </View>
    );
  }

  const role = user?.role;
  const metrics = data?.metrics;
  const isTeacher = role === 'TEACHER';
  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL';
  const isHod = role === 'HOD';
  const isAdminOrHod = isAdmin || isHod;

  const student = activeStudent || {
    full_name: 'Darshini B',
    class_name: 'Class 10',
    section_name: 'Section A',
    photo_url: null,
  };

  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formattedDate = `${now.getDate()} ${months[now.getMonth()]}, ${now.getFullYear()}`;

  return (
    <>
      <ScrollView
        style={styles.container}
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
      {/* Unified Header with Dark Blue Moving Gradient Background */}
      <MovingGradientBackground style={styles.headerContainer}>
        {/* School Name Top Row: 3 dashes in left corner, School name alone at center, School icon in right corner */}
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
              {user?.institute?.name || 'ViviDarsh Public School'}
            </Text>
          </View>

          {/* Right Corner: School icon / logo */}
          <View style={styles.headerCorner}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoBadgeText}>L</Text>
            </View>
          </View>
        </View>

        {/* Welcome Strip Row: Profile picture on left of Welcome, Student name and Std & Sec below, Date on right in one line */}
        <View style={styles.welcomeStrip}>
          <View style={styles.welcomeLeft}>
            <View style={styles.studentAvatarContainer}>
              {!isTeacher && !isAdminOrHod && student.photo_url ? (
                <Image source={{ uri: student.photo_url }} style={styles.studentPhoto} />
              ) : (
                <View style={styles.studentAvatarFallback}>
                  <Text style={styles.studentAvatarText}>
                    {getInitials(isTeacher || isAdminOrHod ? user?.fullName : student.full_name)}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.welcomeTextGroup}>
              <Text style={styles.welcomeGreeting}>Welcome,</Text>
              <Text style={styles.studentName} numberOfLines={1}>
                {isTeacher || isAdminOrHod ? (user?.fullName || (isHod ? 'Dr T Rajesh Kumar' : 'Administrator')) : student.full_name}
              </Text>
              <Text style={styles.studentClassSec}>
                {isHod
                  ? (user?.teacher?.department ? `Head of Department • ${user.teacher.department}` : 'Head of Department • IT')
                  : isTeacher
                  ? (user?.teacher?.department ? `${user.teacher.department} • Faculty` : 'Teacher • Faculty')
                  : isAdmin
                  ? 'Administrator'
                  : formatClassSec(student.class_name, student.section_name)}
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

      {/* Quick Action Shortcuts: Exactly 5 in a straight single row */}
      <View style={styles.quickActionsSection}>
        <Text style={styles.sectionHeader}>Quick Actions</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRow}
        >
          {/* 1. Attendance */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => onNavigate && onNavigate('attendance')}
            activeOpacity={0.8}
          >
            <View style={styles.roundedIconContainer}>
              <Image
                source={require('../../assets/attendance logo.png')}
                style={styles.actionIconImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel} numberOfLines={1}>
              Attendance
            </Text>
          </TouchableOpacity>

          {/* 2. Homework */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => onNavigate && onNavigate('homework')}
            activeOpacity={0.8}
          >
            <View style={styles.roundedIconContainer}>
              <Image
                source={require('../../assets/homework.png')}
                style={styles.actionIconImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel} numberOfLines={1}>
              Homework
            </Text>
          </TouchableOpacity>

          {/* 3. Timetable */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => onNavigate && onNavigate('timetable')}
            activeOpacity={0.8}
          >
            <View style={styles.roundedIconContainer}>
              <Image
                source={require('../../assets/timetable logo.jpg')}
                style={styles.actionIconImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel} numberOfLines={1}>
              Timetable
            </Text>
          </TouchableOpacity>

          {/* 4. Marksheet */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => onNavigate && onNavigate('marksheet')}
            activeOpacity={0.8}
          >
            <View style={styles.roundedIconContainer}>
              <Image
                source={require('../../assets/marksheet logo.jpg')}
                style={styles.actionIconImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel} numberOfLines={1}>
              Marksheet
            </Text>
          </TouchableOpacity>

          {/* 5. Events */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => onNavigate && onNavigate('events')}
            activeOpacity={0.8}
          >
            <View style={styles.roundedIconContainer}>
              <Image
                source={require('../../assets/events.png')}
                style={styles.actionIconImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel} numberOfLines={1}>
              Events
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* HOD SPECIFIC VIEW: Today's Attendance Overview with Pie Chart & Choose Class Filter, then Announcements below */}
      {role === 'HOD' && metrics && (
        <View style={styles.section}>
          {/* Today's Attendance Overview Card */}
          <View style={styles.hodAttendanceCard}>
            <View style={styles.hodCardHeader}>
              <View>
                <Text style={styles.hodCardTitle}>Today's Attendance Overview</Text>
                <Text style={styles.hodCardSubtitle}>Live attendance and punctuality</Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>Live</Text>
              </View>
            </View>

            {/* Filter option: Choose Class */}
            <View style={styles.classFilterContainer}>
              <Text style={styles.filterLabel}>Choose Class:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.classChipsScroll}
              >
                <TouchableOpacity
                  style={[
                    styles.classChip,
                    selectedClassId === 'ALL' && styles.classChipActive,
                  ]}
                  onPress={() => handleSelectClass('ALL')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.classChipText,
                      selectedClassId === 'ALL' && styles.classChipTextActive,
                    ]}
                  >
                    All Classes
                  </Text>
                </TouchableOpacity>

                {data.classes?.map((c: any) => (
                  <TouchableOpacity
                    key={c.class_id}
                    style={[
                      styles.classChip,
                      selectedClassId === c.class_id && styles.classChipActive,
                    ]}
                    onPress={() => handleSelectClass(c.class_id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.classChipText,
                        selectedClassId === c.class_id && styles.classChipTextActive,
                      ]}
                    >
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
                {/* Total */}
                <View style={styles.numberItemTotal}>
                  <Text style={styles.numberLabel}>Total Marked</Text>
                  <Text style={styles.numberValueTotal}>
                    {metrics.todayAttendance?.totalMarked || 0}
                  </Text>
                </View>

                {/* Present */}
                <View style={styles.numberItemPresent}>
                  <View style={styles.numberItemLabelRow}>
                    <View style={[styles.statDot, { backgroundColor: '#16A34A' }]} />
                    <Text style={styles.numberLabelPresent}>Present</Text>
                  </View>
                  <Text style={styles.numberValuePresent}>
                    {metrics.todayAttendance?.presentCount || 0}{' '}
                    <Text style={styles.percentageText}>
                      ({metrics.todayAttendance?.presentPct || metrics.todayAttendance?.percentage || 0}%)
                    </Text>
                  </Text>
                </View>

                {/* Absent */}
                <View style={styles.numberItemAbsent}>
                  <View style={styles.numberItemLabelRow}>
                    <View style={[styles.statDot, { backgroundColor: '#DC2626' }]} />
                    <Text style={styles.numberLabelAbsent}>Absent</Text>
                  </View>
                  <Text style={styles.numberValueAbsent}>
                    {metrics.todayAttendance?.absentCount || 0}{' '}
                    <Text style={styles.percentageText}>
                      ({metrics.todayAttendance?.absentPct || 0}%)
                    </Text>
                  </Text>
                </View>

                {/* Late */}
                <View style={styles.numberItemLate}>
                  <View style={styles.numberItemLabelRow}>
                    <View style={[styles.statDot, { backgroundColor: '#D97706' }]} />
                    <Text style={styles.numberLabelLate}>Late</Text>
                  </View>
                  <Text style={styles.numberValueLate}>
                    {metrics.todayAttendance?.lateCount || 0}{' '}
                    <Text style={styles.percentageText}>
                      ({metrics.todayAttendance?.latePct || 0}%)
                    </Text>
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Announcements appearing below Today's Attendance Overview */}
          <View style={styles.announcementsSection}>
            <View style={styles.announcementHeaderRow}>
              <View>
                <Text style={styles.sectionHeader}>📢 Department Announcements</Text>
                <Text style={styles.sectionSubHeader}>Official circulars and notices</Text>
              </View>
              <TouchableOpacity onPress={() => onNavigate && onNavigate('announcements')}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {data.recentAnnouncements?.length > 0 ? (
              <View style={styles.announcementsList}>
                {data.recentAnnouncements.map((a: any) => (
                  <View key={a.id} style={styles.announcementCard}>
                    <View style={styles.announcementTopRow}>
                      <Text style={styles.announcementTitle} numberOfLines={2}>
                        {a.title}
                      </Text>
                      <View style={styles.announcementBadge}>
                        <Text style={styles.announcementBadgeText}>
                          {a.target_type === 'SCHOOL' ? 'Campus' : a.target_type}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.announcementMessage} numberOfLines={3}>
                      {a.message}
                    </Text>

                    <View style={styles.announcementFooter}>
                      <Text style={styles.announcementAuthor}>
                        {a.created_by_name || 'HOD Office'}
                      </Text>
                      <Text style={styles.announcementDate}>
                        {new Date(a.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyAnnouncements}>
                <Text style={styles.emptyAnnouncementsText}>No active announcements posted.</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* ADMIN & PRINCIPAL METRICS */}
      {(role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Institutional Overview</Text>
          <View style={styles.grid}>
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Enrolled Students</Text>
                <Text style={styles.kpiEmoji}>🎓</Text>
              </View>
              <Text style={styles.kpiValue}>{metrics.totalStudents}</Text>
              <Text style={[styles.kpiSub, { color: colors.primary }]}>Active Enrollment</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Teaching Faculty</Text>
                <Text style={styles.kpiEmoji}>👩‍🏫</Text>
              </View>
              <Text style={styles.kpiValue}>{metrics.totalTeachers}</Text>
              <Text style={[styles.kpiSub, { color: colors.accentCyan }]}>Instructors & Staff</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Today's Attendance</Text>
                <Text style={styles.kpiEmoji}>📊</Text>
              </View>
              <Text style={[styles.kpiValue, { color: colors.accentEmerald }]}>
                {metrics.todayAttendance?.percentage || 0}%
              </Text>
              <Text style={styles.kpiSub}>
                {metrics.todayAttendance?.presentCount || 0} Present Today
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Collected Fees</Text>
                <Text style={styles.kpiEmoji}>💰</Text>
              </View>
              <Text style={[styles.kpiValue, { color: colors.accentAmber }]}>
                ₹{(metrics.fees?.totalCollected || 0).toLocaleString()}
              </Text>
              <Text style={styles.kpiSub}>
                ₹{(metrics.fees?.outstanding || 0).toLocaleString()} Due
              </Text>
            </View>
          </View>

          {data.upcomingExams?.length > 0 && (
            <View style={styles.glassPanel}>
              <Text style={styles.panelTitle}>📝 Upcoming Examinations</Text>
              {data.upcomingExams.map((e: any) => (
                <View key={e.id} style={styles.listItem}>
                  <Text style={styles.itemTitle}>{e.exam_name}</Text>
                  <Text style={styles.itemMuted}>
                    {e.start_date ? new Date(e.start_date).toLocaleDateString() : 'TBA'} •{' '}
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>{e.status}</Text>
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* TEACHER METRICS */}
      {role === 'TEACHER' && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Faculty Classroom Tasks</Text>
          <View style={styles.grid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Assigned Classes</Text>
              <Text style={styles.kpiValue}>{metrics.assignedClassesCount}</Text>
              <Text style={styles.kpiSub}>Active Sections</Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Today's Periods</Text>
              <Text style={styles.kpiValue}>{metrics.todayPeriodsCount}</Text>
              <Text style={styles.kpiSub}>Scheduled Slots</Text>
            </View>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Active Homework</Text>
              <Text style={styles.kpiValue}>{metrics.activeHomeworkCount}</Text>
              <Text style={styles.kpiSub}>Pending Submissions</Text>
            </View>
          </View>

          {data.todayTimetable?.length > 0 && (
            <View style={styles.glassPanel}>
              <Text style={styles.panelTitle}>⏰ Today's Class Timetable</Text>
              {data.todayTimetable.map((tt: any) => (
                <View key={tt.id} style={styles.listItem}>
                  <Text style={styles.itemTitle}>
                    Period {tt.period_number}: {tt.subject_name}
                  </Text>
                  <Text style={styles.itemMuted}>
                    {tt.class_name} - {tt.section_name} ({tt.start_time?.slice(0, 5)} - {tt.end_time?.slice(0, 5)})
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* PARENT METRICS */}
      {role === 'PARENT' && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Enrolled Children</Text>
          {data.children?.map((c: any) => (
            <View key={c.id} style={styles.glassPanel}>
              <View style={styles.childHeader}>
                <View style={styles.avatarMini}>
                  <Text style={styles.avatarMiniText}>{c.full_name?.charAt(0) || 'S'}</Text>
                </View>
                <View>
                  <Text style={styles.itemTitle}>{c.full_name}</Text>
                  <Text style={styles.itemMuted}>
                    Admission No: {c.admission_number} • Class: {c.class_name || 'N/A'} - {c.section_name || 'N/A'}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ACCOUNTANT METRICS */}
      {role === 'ACCOUNTANT' && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Accounts Ledger</Text>
          <View style={styles.grid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Invoiced</Text>
              <Text style={styles.kpiValue}>₹{metrics.totalInvoiced?.toLocaleString()}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Collected</Text>
              <Text style={[styles.kpiValue, { color: colors.accentEmerald }]}>
                ₹{metrics.totalCollected?.toLocaleString()}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Outstanding Dues</Text>
              <Text style={[styles.kpiValue, { color: colors.accentRose }]}>
                ₹{metrics.outstandingBalance?.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  </>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  scrollContent: {
    paddingBottom: 28,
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
  headerCorner: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hamburgerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
  },
  hamburgerDash: {
    width: 18,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  schoolNameCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  schoolNameText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadgeText: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  welcomeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  welcomeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  studentAvatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    marginRight: 14,
  },
  studentPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  studentAvatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    borderWidth: 2,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarText: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 22,
  },
  welcomeTextGroup: {
    flex: 1,
    justifyContent: 'center',
  },
  welcomeGreeting: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#93C5FD',
    marginBottom: 2,
  },
  studentName: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    marginBottom: 3,
  },
  studentClassSec: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    fontWeight: '700',
    color: '#67E8F9',
  },
  dateRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  datePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dateText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bgLight,
    padding: 20,
  },
  loadingText: {
    fontFamily: 'PlusJakartaSans-Medium',
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 14,
  },
  quickActionsSection: {
    paddingTop: 18,
    marginBottom: 10,
  },
  sectionHeader: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 14,
    paddingHorizontal: 16,
    letterSpacing: -0.2,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  actionItem: {
    width: 82,
    alignItems: 'center',
    marginHorizontal: 1,
  },
  roundedIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  actionIconImage: {
    width: 54,
    height: 54,
  },
  actionLabel: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 7,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    margin: 16,
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  errorText: {
    fontFamily: 'PlusJakartaSans-Medium',
    color: colors.dangerText,
    fontSize: 12,
    flex: 1,
  },
  retryBtn: {
    backgroundColor: colors.accentRose,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    fontFamily: 'PlusJakartaSans-Bold',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 11,
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    backgroundColor: '#FFFFFF',
    width: '48%',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  kpiLabel: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  kpiEmoji: {
    fontSize: 14,
  },
  kpiValue: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginVertical: 4,
    letterSpacing: -0.4,
  },
  kpiSub: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: colors.textMuted,
  },
  glassPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  panelTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  listItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  itemMuted: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  childHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarMini: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarMiniText: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 16,
  },
  hodAttendanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  hodCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  hodCardTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hodCardSubtitle: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    color: '#166534',
    fontWeight: '800',
  },
  classFilterContainer: {
    marginBottom: 14,
  },
  filterLabel: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  classChipsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  classChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  classChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  classChipText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  classChipTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  chartAndNumbersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 4,
  },
  pieContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  numbersColumn: {
    flex: 1,
    gap: 8,
  },
  numberItemTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  numberLabel: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 11.5,
    color: '#475569',
  },
  numberValueTotal: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  numberItemPresent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  numberItemLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  numberLabelPresent: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#166534',
    fontWeight: '700',
  },
  numberValuePresent: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '800',
    color: '#15803D',
  },
  numberItemAbsent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  numberLabelAbsent: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#991B1B',
    fontWeight: '700',
  },
  numberValueAbsent: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
  numberItemLate: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  numberLabelLate: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#92400E',
    fontWeight: '700',
  },
  numberValueLate: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '800',
    color: '#D97706',
  },
  percentageText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  announcementsSection: {
    marginTop: 4,
    marginBottom: 16,
  },
  announcementHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionSubHeader: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  viewAllText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  announcementsList: {
    gap: 10,
  },
  announcementCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  announcementTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  announcementTitle: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  announcementBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  announcementBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1E40AF',
  },
  announcementMessage: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 8,
  },
  announcementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 6,
  },
  announcementAuthor: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 10.5,
    color: '#64748B',
  },
  announcementDate: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 10.5,
    color: '#94A3B8',
  },
  emptyAnnouncements: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyAnnouncementsText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    color: colors.textSecondary,
  },
});
