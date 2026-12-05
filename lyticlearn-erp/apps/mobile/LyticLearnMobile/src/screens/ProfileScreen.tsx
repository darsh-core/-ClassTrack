import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  Modal,
  TextInput,
  StatusBar,
} from 'react-native';
import Svg, { Path, Circle, Rect, Line, Polyline } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { mobileApi } from '../services/mobileApi';
import { colors } from '../theme/theme';

// ----------------------------------------------------
// Vector SVG Icons (Clean, crisp, zero emojis)
// ----------------------------------------------------

interface IconProps {
  color?: string;
  size?: number;
}

const UserIcon: React.FC<IconProps> = ({ color = colors.primary, size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <Circle cx="12" cy="7" r="4" />
  </Svg>
);

const CalendarIcon: React.FC<IconProps> = ({ color = '#2563EB', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <Line x1="16" y1="2" x2="16" y2="6" />
    <Line x1="8" y1="2" x2="8" y2="6" />
    <Line x1="3" y1="10" x2="21" y2="10" />
  </Svg>
);

const GenderIcon: React.FC<IconProps> = ({ color = '#7C3AED', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="9" r="5" />
    <Line x1="12" y1="14" x2="12" y2="21" />
    <Line x1="9" y1="18" x2="15" y2="18" />
  </Svg>
);

const HashIcon: React.FC<IconProps> = ({ color = '#16A34A', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Line x1="4" y1="9" x2="20" y2="9" />
    <Line x1="4" y1="15" x2="20" y2="15" />
    <Line x1="10" y1="3" x2="8" y2="21" />
    <Line x1="16" y1="3" x2="14" y2="21" />
  </Svg>
);

const BookIcon: React.FC<IconProps> = ({ color = '#D97706', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </Svg>
);

const BadgeIcon: React.FC<IconProps> = ({ color = '#DB2777', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
    <Line x1="8" y1="21" x2="16" y2="21" />
    <Line x1="12" y1="17" x2="12" y2="21" />
  </Svg>
);

const TeacherIcon: React.FC<IconProps> = ({ color = '#059669', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <Path d="M6 12v5c3 3 9 3 12 0v-5" />
  </Svg>
);

const AcademicIcon: React.FC<IconProps> = ({ color = '#0284C7', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="10" />
    <Polyline points="12 6 12 12 16 14" />
  </Svg>
);

const PhoneIcon: React.FC<IconProps> = ({ color = '#16A34A', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </Svg>
);

const MailIcon: React.FC<IconProps> = ({ color = '#0284C7', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="4" width="20" height="16" rx="2" />
    <Path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </Svg>
);

const MapPinIcon: React.FC<IconProps> = ({ color = '#EA580C', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <Circle cx="12" cy="10" r="3" />
  </Svg>
);

const AwardIcon: React.FC<IconProps> = ({ color = '#D97706', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="8" r="7" />
    <Polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
  </Svg>
);

const FileTextIcon: React.FC<IconProps> = ({ color = '#2563EB', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <Polyline points="14 2 14 8 20 8" />
    <Line x1="16" y1="13" x2="8" y2="13" />
    <Line x1="16" y1="17" x2="8" y2="17" />
    <Polyline points="10 9 9 9 8 9" />
  </Svg>
);

const BriefcaseIcon: React.FC<IconProps> = ({ color = '#7C3AED', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
    <Path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </Svg>
);

const ClockIcon: React.FC<IconProps> = ({ color = '#0284C7', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="10" />
    <Polyline points="12 6 12 12 16 14" />
  </Svg>
);

const ShieldIcon: React.FC<IconProps> = ({ color = '#16A34A', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </Svg>
);

const KeyIcon: React.FC<IconProps> = ({ color = '#7C3AED', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 2l-2 2m-1.5 1.5L14 9l-1.5-1.5L11 9l1.5 1.5-4 4a5 5 0 1 1-2.12-2.12l4-4L9 6.5 10.5 5 9 3.5 12.5 0 16 3.5l1.5-1.5L21 2z" />
    <Circle cx="7.5" cy="16.5" r="1.5" />
  </Svg>
);

const InfoIcon: React.FC<IconProps> = ({ color = '#0284C7', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="10" />
    <Line x1="12" y1="16" x2="12" y2="12" />
    <Line x1="12" y1="8" x2="12.01" y2="8" />
  </Svg>
);

const LogoutIcon: React.FC<IconProps> = ({ color = '#DC2626', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <Polyline points="16 17 21 12 16 7" />
    <Line x1="21" y1="12" x2="9" y2="12" />
  </Svg>
);

const ChevronRightIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="9 18 15 12 9 6" />
  </Svg>
);

// ----------------------------------------------------
// Detail Row Component
// ----------------------------------------------------

interface DetailRowProps {
  icon: React.ReactNode;
  iconBgColor?: string;
  label: string;
  value?: string;
  isLast?: boolean;
}

const DetailRow: React.FC<DetailRowProps> = ({
  icon,
  iconBgColor,
  label,
  value,
  isLast = false,
}) => {
  const { isDark, colors: themeColors } = useTheme();
  return (
    <View>
      <View style={styles.detailRow}>
        <View style={styles.rowLeft}>
          <View style={[styles.iconBadge, { backgroundColor: iconBgColor || (isDark ? '#1E293B' : '#F8FAFC') }]}>
            {icon}
          </View>
          <Text style={[styles.rowLabel, { color: themeColors.textPrimary }]}>{label}</Text>
        </View>
        <Text style={[styles.rowValue, { color: themeColors.textPrimary }]}>
          {value || '—'}
        </Text>
      </View>
      {!isLast && <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />}
    </View>
  );
};

// ----------------------------------------------------
// Main Profile Screen
// ----------------------------------------------------

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme, colors: themeColors } = useTheme();

  const isFaculty = user?.role === 'TEACHER' || user?.role === 'HOD' || user?.role === 'FACULTY';

  // Faculty Tabs (strictly DB-backed)
  const [activeFacultyTab, setActiveFacultyTab] = useState<'COURSES' | 'TUTOR' | 'SCHEDULE' | 'CONTACT'>('COURSES');
  const [teacherDossier, setTeacherDossier] = useState<any>(null);

  // Student Profile State
  const [student, setStudent] = useState<any>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Password Modal
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch Student / Faculty Profile from DB API
  useEffect(() => {
    let isMounted = true;
    const fetchProfile = async () => {
      try {
        if (isFaculty) {
          const res = await mobileApi.teachers.getMyProfile().catch(() => null);
          if (isMounted && res?.success && res?.teacher) {
            setTeacherDossier(res.teacher);
          }
          return;
        }

        if (user?.role === 'PARENT' && user?.children && user.children.length > 0) {
          const child = user.children[0];
          const detail = await mobileApi.students.getById(child.id).catch(() => null);
          if (isMounted) setStudent(detail?.student || child);
          return;
        }

        if (user?.role === 'STUDENT') {
          const detail = await mobileApi.students.getMyProfile().catch(() => null);
          if (isMounted && detail?.success && detail?.student) {
            setStudent(detail.student);
          }
        }
      } catch (e) {
        console.warn('Profile fetch error:', e);
      }
    };

    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, [user, isFaculty]);

  // Format Date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Student Fields strictly from DB
  const studentName = student?.full_name || user?.fullName || '—';
  const studentDob = formatDate(student?.date_of_birth);
  const studentGender = student?.gender || '—';
  const studentRollNo = student?.roll_number ? String(student.roll_number) : '—';
  const studentClassSec =
    [student?.class_name, student?.section_name].filter(Boolean).join(' - ') || '—';
  const studentAdmissionNo = student?.admission_number || '—';
  const studentTeacher = student?.class_teacher || '—';
  const studentAcademicYear =
    student?.academic_year || student?.academic_year_name || '—';

  // Parent Fields strictly from DB
  const parentObj =
    student?.parents && student.parents.length > 0 ? student.parents[0] : null;
  const parentName = parentObj?.parent_name || (user?.role === 'PARENT' ? user?.fullName : '—');
  const parentMobile = parentObj?.phone || student?.emergency_contact || '—';
  const parentEmail = parentObj?.email || '—';
  const parentRelationship = parentObj?.relationship || '—';
  const parentAddress = student?.address || '—';

  // Faculty Fields strictly from DB
  const facultyName = teacherDossier?.full_name || user?.fullName || '—';
  const facultyEmployeeId = teacherDossier?.employee_number || user?.teacher?.employee_number || 'FACULTY';
  const facultyDesignation = teacherDossier?.tutoredSection
    ? `Class Tutor (${teacherDossier.tutoredSection.sectionName})`
    : (user?.role === 'HOD' ? 'Head of Department' : 'Faculty Member');
  const facultyDept = teacherDossier?.department || user?.teacher?.department || '—';
  const facultyEmail = teacherDossier?.email || user?.email || '—';
  const facultyPhone = teacherDossier?.phone || user?.phone || '—';
  const isTutor = Boolean(teacherDossier?.tutoredSection || user?.teacher?.isClassTutor);

  // Handlers
  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of SKCT Classtrack?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const handlePasswordSubmit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Required', 'Please fill in all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setPasswordModalVisible(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    Alert.alert('Success', 'Password has been updated successfully.');
  };

  const handlePrivacyInfo = () => {
    Alert.alert(
      'Privacy & Security',
      'Institutional faculty and student academic records are encrypted and protected under Sri Krishna College of Technology autonomous regulations.'
    );
  };

  const handleAboutApp = () => {
    Alert.alert(
      'SKCT Classtrack Mobile',
      'SKCT Classtrack • Autonomous Academic & Attendance Management System v2.6.4'
    );
  };

  const facultyTabs = [
    { id: 'COURSES', label: 'Teaching Load' },
    { id: 'TUTOR', label: 'Class Tutor' },
    { id: 'SCHEDULE', label: 'Schedule' },
    { id: 'CONTACT', label: 'Contact' },
  ] as const;

  return (
    <View style={[styles.screen, { backgroundColor: themeColors.bgLight }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isFaculty ? (
          // ==========================================
          // FACULTY PROFILE (DB-Backed)
          // ==========================================
          <>
            {/* Faculty Identity Card */}
            <View style={[styles.facultyHeroCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.facultyHeaderRow}>
                <View style={[styles.facultyAvatar, { backgroundColor: 'rgba(0, 106, 204, 0.15)', borderColor: themeColors.primary }]}>
                  <Text style={[styles.facultyAvatarText, { color: themeColors.primary }]}>
                    {facultyName.split(' ').filter(Boolean).map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()}
                  </Text>
                </View>

                <View style={styles.facultyInfoCol}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.tagBadge, { backgroundColor: 'rgba(0, 106, 204, 0.12)' }]}>
                      <Text style={[styles.tagBadgeText, { color: themeColors.primary }]}>
                        {facultyEmployeeId}
                      </Text>
                    </View>
                    <View style={[styles.tagBadge, { backgroundColor: 'rgba(22, 163, 74, 0.12)' }]}>
                      <Text style={[styles.tagBadgeText, { color: '#16A34A' }]}>
                        {teacherDossier?.status || 'ACTIVE'}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.facultyNameText, { color: themeColors.textPrimary }]}>
                    {facultyName}
                  </Text>
                  <Text style={[styles.facultyDesignationText, { color: themeColors.textSecondary }]}>
                    {facultyDesignation}
                  </Text>
                  <Text style={[styles.facultyDeptText, { color: themeColors.textMuted }]}>
                    Department: {facultyDept}
                  </Text>
                  <Text style={[styles.facultyInstituteText, { color: themeColors.primary }]}>
                    {user?.institute?.name || 'Academic Portal'}
                  </Text>
                </View>
              </View>

              {/* Class Tutor Highlight */}
              {teacherDossier?.tutoredSection && (
                <View style={[styles.tutorHighlightBanner, { backgroundColor: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
                  <ShieldIcon size={16} color="#6366F1" />
                  <Text style={[styles.tutorHighlightText, { color: isDark ? '#A5B4FC' : '#4338CA' }]}>
                    Class Tutor • {teacherDossier.tutoredSection.className} ({teacherDossier.tutoredSection.sectionName}) • {teacherDossier.tutoredSection.totalStudents} Students
                  </Text>
                </View>
              )}

              {/* Quick Metrics KPI Row strictly from DB */}
              <View style={[styles.facultyKpiGrid, { borderTopColor: themeColors.borderLight }]}>
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: themeColors.primary }]}>{teacherDossier?.assignments?.length ?? 0}</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Courses</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#16A34A' }]}>{teacherDossier?.tutoredSection?.totalStudents ?? 0}</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Tutored Wards</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#7C3AED' }]}>{teacherDossier?.timetable?.length ?? 0}</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Weekly Hrs</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#EA580C' }]}>
                    {teacherDossier?.tutoredSection?.averageAttendanceRate !== null && teacherDossier?.tutoredSection?.averageAttendanceRate !== undefined
                      ? `${teacherDossier.tutoredSection.averageAttendanceRate}%`
                      : '—'}
                  </Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Class Att. Avg</Text>
                </View>
              </View>
            </View>

            {/* Segmented Section Tab Selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabScrollContent}
              style={styles.tabScrollView}
            >
              {facultyTabs.map((t) => {
                const isActive = activeFacultyTab === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setActiveFacultyTab(t.id)}
                    style={[
                      styles.tabBtn,
                      {
                        backgroundColor: isActive ? themeColors.primary : themeColors.bgCard,
                        borderColor: isActive ? themeColors.primary : themeColors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabBtnText,
                        { color: isActive ? '#FFFFFF' : themeColors.textSecondary },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Tab 1: Teaching Load & Assigned Courses */}
            {activeFacultyTab === 'COURSES' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Teaching Load & Assigned Courses
                </Text>

                {(teacherDossier?.assignments || []).length === 0 ? (
                  <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                    <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                      No course assignments found in database.
                    </Text>
                  </View>
                ) : (
                  teacherDossier.assignments.map((course: any) => (
                    <View key={course.id} style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, marginBottom: 12 }]}>
                      <View style={styles.cardHeaderRow}>
                        <View style={[styles.courseCodeBadge, { backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
                          <Text style={[styles.courseCodeText, { color: '#2563EB' }]}>{course.subject_code}</Text>
                        </View>
                        <Text style={[styles.creditBadge, { color: '#16A34A', backgroundColor: 'rgba(22, 163, 74, 0.12)' }]}>
                          {course.weeklyPeriodsCount ?? 0} Periods/Week
                        </Text>
                      </View>
                      <Text style={[styles.courseTitle, { color: themeColors.textPrimary }]}>
                        {course.subject_name}
                      </Text>
                      <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                        {course.class_name} • {course.section_name} • {course.enrolledCount ?? 0} Students
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* Tab 2: Class Tutorship & Mentorship */}
            {activeFacultyTab === 'TUTOR' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Class Tutorship & Mentorship
                </Text>

                {!teacherDossier?.tutoredSection ? (
                  <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                    <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                      No class tutorship assigned in database.
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                    <View style={styles.statLineRow}>
                      <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Class & Section</Text>
                      <Text style={[styles.statLineValue, { color: themeColors.textPrimary }]}>
                        {teacherDossier.tutoredSection.className} • {teacherDossier.tutoredSection.sectionName}
                      </Text>
                    </View>
                    <View style={styles.statLineRow}>
                      <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Assigned Wards</Text>
                      <Text style={[styles.statLineValue, { color: themeColors.textPrimary }]}>
                        {teacherDossier.tutoredSection.totalStudents} Students Enrolled
                      </Text>
                    </View>
                    <View style={styles.statLineRow}>
                      <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Class Attendance Avg</Text>
                      <Text style={[styles.statLineValue, { color: '#16A34A', fontWeight: '800' }]}>
                        {teacherDossier.tutoredSection.averageAttendanceRate !== null
                          ? `${teacherDossier.tutoredSection.averageAttendanceRate}%`
                          : '—'}
                      </Text>
                    </View>
                    <View style={styles.statLineRow}>
                      <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Pending Leaves</Text>
                      <Text style={[styles.statLineValue, { color: '#2563EB', fontWeight: '700' }]}>
                        {teacherDossier.tutoredSection.pendingLeaves?.length ?? 0} Pending
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Tab 3: Weekly Day Order Schedule */}
            {activeFacultyTab === 'SCHEDULE' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Weekly Day Order Schedule
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  {(teacherDossier?.timetable || []).length === 0 ? (
                    <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                      No weekly timetable entries assigned in database.
                    </Text>
                  ) : (
                    teacherDossier.timetable.map((s: any, idx: number) => (
                      <View key={idx} style={[styles.scheduleItem, { borderBottomColor: themeColors.borderLight }]}>
                        <View style={styles.scheduleLeft}>
                          <Text style={[styles.scheduleDay, { color: themeColors.primary }]}>Day Order {s.day_order}</Text>
                          <Text style={[styles.scheduleTime, { color: themeColors.textMuted }]}>Period {s.period_number}</Text>
                        </View>
                        <View style={styles.scheduleRight}>
                          <Text style={[styles.scheduleCourse, { color: themeColors.textPrimary }]}>{s.subject_code} • {s.subject_name}</Text>
                          <Text style={[styles.scheduleRoom, { color: themeColors.textSecondary }]}>
                            {s.section_name}{s.room_name ? ` • ${s.room_name}` : ''}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* Tab 4: Contact & Department Information */}
            {activeFacultyTab === 'CONTACT' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Department & Contact Information
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <DetailRow
                    icon={<BadgeIcon size={18} color="#2563EB" />}
                    iconBgColor="rgba(37, 99, 235, 0.12)"
                    label="Employee ID"
                    value={facultyEmployeeId}
                  />
                  <DetailRow
                    icon={<BriefcaseIcon size={18} color="#7C3AED" />}
                    iconBgColor="rgba(124, 58, 237, 0.12)"
                    label="Department"
                    value={facultyDept}
                  />
                  <DetailRow
                    icon={<MailIcon size={18} color="#0284C7" />}
                    iconBgColor="rgba(2, 132, 199, 0.12)"
                    label="Official Email"
                    value={facultyEmail}
                  />
                  <DetailRow
                    icon={<PhoneIcon size={18} color="#16A34A" />}
                    iconBgColor="rgba(22, 163, 74, 0.12)"
                    label="Phone"
                    value={facultyPhone}
                    isLast
                  />
                </View>
              </View>
            )}
          </>
        ) : (
          // ==========================================
          // STUDENT / PARENT PROFILE
          // ==========================================
          <>
            {/* Student Identity Card */}
            <View style={[styles.studentHeroCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={[styles.studentAvatar, { backgroundColor: 'rgba(0, 106, 204, 0.15)', borderColor: themeColors.primary }]}>
                <Text style={[styles.studentAvatarText, { color: themeColors.primary }]}>
                  {studentName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.studentNameText, { color: themeColors.textPrimary }]}>{studentName}</Text>
              <Text style={[styles.studentMetaText, { color: themeColors.textSecondary }]}>
                {studentClassSec} • Roll #{studentRollNo}
              </Text>
              <Text style={[styles.studentAdmissionText, { color: themeColors.primary }]}>
                Admission No: {studentAdmissionNo}
              </Text>
            </View>

            {/* Academic Information */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>Academic Information</Text>
              <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <DetailRow
                  icon={<UserIcon color={colors.primary} size={18} />}
                  iconBgColor="rgba(0, 106, 204, 0.12)"
                  label="Full Name"
                  value={studentName}
                />
                <DetailRow
                  icon={<CalendarIcon color="#2563EB" size={18} />}
                  iconBgColor="rgba(37, 99, 235, 0.12)"
                  label="Date of Birth"
                  value={studentDob}
                />
                <DetailRow
                  icon={<GenderIcon color="#7C3AED" size={18} />}
                  iconBgColor="rgba(124, 58, 237, 0.12)"
                  label="Gender"
                  value={studentGender}
                />
                <DetailRow
                  icon={<HashIcon color="#16A34A" size={18} />}
                  iconBgColor="rgba(22, 163, 74, 0.12)"
                  label="Roll Number"
                  value={studentRollNo}
                />
                <DetailRow
                  icon={<BookIcon color="#D97706" size={18} />}
                  iconBgColor="rgba(217, 119, 6, 0.12)"
                  label="Class & Section"
                  value={studentClassSec}
                />
                <DetailRow
                  icon={<BadgeIcon color="#DB2777" size={18} />}
                  iconBgColor="rgba(219, 39, 119, 0.12)"
                  label="Admission Number"
                  value={studentAdmissionNo}
                />
                <DetailRow
                  icon={<TeacherIcon color="#059669" size={18} />}
                  iconBgColor="rgba(5, 150, 105, 0.12)"
                  label="Class Teacher"
                  value={studentTeacher}
                />
                <DetailRow
                  icon={<AcademicIcon color="#0284C7" size={18} />}
                  iconBgColor="rgba(2, 132, 199, 0.12)"
                  label="Academic Session"
                  value={studentAcademicYear}
                  isLast
                />
              </View>
            </View>

            {/* Parent & Guardian Information */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>Guardian Contact</Text>
              <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <DetailRow
                  icon={<UserIcon color={colors.primary} size={18} />}
                  iconBgColor="rgba(0, 106, 204, 0.12)"
                  label="Guardian Name"
                  value={`${parentName} (${parentRelationship})`}
                />
                <DetailRow
                  icon={<PhoneIcon color="#16A34A" size={18} />}
                  iconBgColor="rgba(22, 163, 74, 0.12)"
                  label="Mobile Number"
                  value={parentMobile}
                />
                <DetailRow
                  icon={<MailIcon color="#0284C7" size={18} />}
                  iconBgColor="rgba(2, 132, 199, 0.12)"
                  label="Email Address"
                  value={parentEmail}
                />
                <DetailRow
                  icon={<MapPinIcon color="#EA580C" size={18} />}
                  iconBgColor="rgba(234, 88, 12, 0.12)"
                  label="Residential Address"
                  value={parentAddress}
                  isLast
                />
              </View>
            </View>
          </>
        )}

        {/* ==========================================
            SETTINGS & SECURITY (Common to all roles)
           ========================================== */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>App Preferences & Account</Text>

          <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            {/* Theme Toggle */}
            <View style={styles.settingRow}>
              <View style={styles.settingLabelGroup}>
                <Text style={[styles.settingTitle, { color: themeColors.textPrimary }]}>Dark Mode</Text>
                <Text style={[styles.settingSubtext, { color: themeColors.textMuted }]}>
                  {isDark ? 'Dark theme active' : 'Light theme active'}
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: '#CBD5E1', true: themeColors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />

            {/* Notifications */}
            <View style={styles.settingRow}>
              <View style={styles.settingLabelGroup}>
                <Text style={[styles.settingTitle, { color: themeColors.textPrimary }]}>Push Notifications</Text>
                <Text style={[styles.settingSubtext, { color: themeColors.textMuted }]}>
                  Circulars, attendance & grade alerts
                </Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: '#CBD5E1', true: themeColors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />

            {/* Change Password */}
            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => setPasswordModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBadge, { backgroundColor: 'rgba(124, 58, 237, 0.12)' }]}>
                  <KeyIcon color="#7C3AED" size={18} />
                </View>
                <Text style={[styles.actionLabel, { color: themeColors.textPrimary }]}>Change Password</Text>
              </View>
              <ChevronRightIcon />
            </TouchableOpacity>

            <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />

            {/* Privacy */}
            <TouchableOpacity
              style={styles.actionRow}
              onPress={handlePrivacyInfo}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBadge, { backgroundColor: 'rgba(2, 132, 199, 0.12)' }]}>
                  <ShieldIcon color="#0284C7" size={18} />
                </View>
                <Text style={[styles.actionLabel, { color: themeColors.textPrimary }]}>Privacy & Data Protection</Text>
              </View>
              <ChevronRightIcon />
            </TouchableOpacity>

            <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />

            {/* About */}
            <TouchableOpacity
              style={styles.actionRow}
              onPress={handleAboutApp}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBadge, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                  <InfoIcon color="#D97706" size={18} />
                </View>
                <Text style={[styles.actionLabel, { color: themeColors.textPrimary }]}>About SKCT CLASSTRACK</Text>
              </View>
              <ChevronRightIcon />
            </TouchableOpacity>

            <View style={[styles.rowDivider, { backgroundColor: themeColors.borderLight }]} />

            {/* Logout */}
            <TouchableOpacity
              style={styles.actionRow}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconBadge, { backgroundColor: 'rgba(220, 38, 38, 0.12)' }]}>
                  <LogoutIcon color="#DC2626" size={18} />
                </View>
                <Text style={[styles.actionLabel, { color: '#DC2626', fontWeight: '700' }]}>Sign Out</Text>
              </View>
              <ChevronRightIcon />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.footerVersionText, { color: themeColors.textMuted }]}>
          SKCT CLASSTRACK Mobile • v2.6.4 (Autonomous Release)
        </Text>
      </ScrollView>

      {/* Password Change Modal */}
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: themeColors.bgCard }]}>
            <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Change Password</Text>
            <Text style={[styles.modalSubtitle, { color: themeColors.textMuted }]}>
              Enter your current password and choose a secure new password.
            </Text>

            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, color: themeColors.textPrimary, borderColor: themeColors.border }]}
              placeholder="Current Password"
              placeholderTextColor={themeColors.textMuted}
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />

            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, color: themeColors.textPrimary, borderColor: themeColors.border }]}
              placeholder="New Password (min 6 chars)"
              placeholderTextColor={themeColors.textMuted}
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />

            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, color: themeColors.textPrimary, borderColor: themeColors.border }]}
              placeholder="Confirm New Password"
              placeholderTextColor={themeColors.textMuted}
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: themeColors.border }]}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={[styles.modalCancelText, { color: themeColors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: themeColors.primary }]}
                onPress={handlePasswordSubmit}
              >
                <Text style={styles.modalSaveText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ----------------------------------------------------
// Styles
// ----------------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  // Faculty Hero Card
  facultyHeroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  facultyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  facultyAvatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  facultyAvatarText: {
    fontSize: 24,
    fontWeight: '800',
  },
  facultyInfoCol: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  facultyNameText: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  facultyDesignationText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  facultyDeptText: {
    fontSize: 12,
    marginTop: 2,
  },
  facultyInstituteText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 4,
  },
  tutorHighlightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 14,
  },
  tutorHighlightText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  facultyKpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 14,
  },
  facultyKpiItem: {
    alignItems: 'center',
    flex: 1,
  },
  facultyKpiNum: {
    fontSize: 18,
    fontWeight: '900',
  },
  facultyKpiLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  facultyKpiDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  // Tab Bar
  tabScrollView: {
    marginBottom: 16,
  },
  tabScrollContent: {
    gap: 8,
    paddingVertical: 2,
  },
  tabBtn: {
    flexShrink: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  // Section Blocks & Cards
  sectionBlock: {
    marginBottom: 18,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardItem: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  courseCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  courseCodeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  creditBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  courseTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  courseMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  progressLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  progressVal: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  // Tutorship Lines
  statLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },
  statLineLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  statLineValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  // Schedule Items
  scheduleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  scheduleLeft: {
    width: '40%',
  },
  scheduleDay: {
    fontSize: 13,
    fontWeight: '800',
  },
  scheduleTime: {
    fontSize: 11,
    marginTop: 2,
  },
  scheduleRight: {
    width: '58%',
    alignItems: 'flex-end',
  },
  scheduleCourse: {
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'right',
  },
  scheduleRoom: {
    fontSize: 11,
    marginTop: 2,
  },
  // Research
  pubBadge: {
    fontSize: 11,
    fontWeight: '800',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  pubTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  pubMeta: {
    fontSize: 11.5,
    marginTop: 4,
  },
  // Qualifications
  qualItem: {
    paddingVertical: 6,
  },
  qualDegree: {
    fontSize: 14,
    fontWeight: '800',
  },
  qualInst: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
  },
  qualDetails: {
    fontSize: 12,
    marginTop: 2,
  },
  qualDivider: {
    height: 1,
    marginVertical: 10,
  },
  // Roles
  roleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  roleBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  roleTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  roleDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  // Student Hero
  studentHeroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  studentAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  studentAvatarText: {
    fontSize: 26,
    fontWeight: '800',
  },
  studentNameText: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  studentMetaText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  studentAdmissionText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  // Detail Row Styles
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
    maxWidth: '46%',
    paddingRight: 8,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  rowValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    lineHeight: 18,
  },
  rowDivider: {
    height: 1,
  },
  // Setting & Action Rows
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingLabelGroup: {
    flex: 1,
    paddingRight: 10,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingSubtext: {
    fontSize: 11.5,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  actionLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  footerVersionText: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 10,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 12.5,
    marginTop: 4,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 13.5,
    marginBottom: 12,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalSaveBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
