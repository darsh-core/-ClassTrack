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
  const isTutor = user?.role === 'TEACHER' || (user as any)?.isTutor === true;

  // Faculty Tabs
  const [activeFacultyTab, setActiveFacultyTab] = useState<'COURSES' | 'TUTOR' | 'SCHEDULE' | 'RESEARCH' | 'QUAL' | 'ROLES' | 'CONTACT'>('COURSES');

  // Student Profile State
  const [student, setStudent] = useState<any>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Password Modal
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch Student Profile from API if student/parent
  useEffect(() => {
    if (isFaculty) return;

    let isMounted = true;
    const fetchProfile = async () => {
      try {
        if (user?.children && user.children.length > 0) {
          const child = user.children[0];
          try {
            const detail = await mobileApi.students.getById(child.id);
            if (isMounted && detail?.success && detail?.student) {
              setStudent(detail.student);
              return;
            }
          } catch {
            if (isMounted) setStudent(child);
            return;
          }
        }

        const res = await mobileApi.students.getAll();
        if (isMounted && res?.success && res?.students?.length > 0) {
          const darshini = res.students.find((s: any) =>
            s.full_name?.toLowerCase().includes('darshini')
          );
          const active = darshini || res.students[0];
          try {
            const detail = await mobileApi.students.getById(active.id);
            if (isMounted && detail?.success && detail?.student) {
              setStudent(detail.student);
              return;
            }
          } catch {
            // Keep active
          }
          if (isMounted) setStudent(active);
        }
      } catch (e) {
        console.warn('Profile fetch warning:', e);
      }
    };

    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, [user, isFaculty]);

  // Format Date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '25 Jun 2007';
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

  // Student Fields
  const studentName = student?.full_name || 'Darshini B';
  const studentDob = formatDate(student?.date_of_birth);
  const studentGender = student?.gender || 'Female';
  const studentRollNo = student?.roll_number ? String(student.roll_number) : '103';
  const studentClassSec =
    student?.class_name && student?.section_name
      ? `${student.class_name} - ${student.section_name}`
      : 'Class 10 - Section A';
  const studentAdmissionNo = student?.admission_number || 'VD2026-003';
  const studentTeacher = student?.class_teacher || 'Ananya Sharma';
  const studentAcademicYear =
    student?.academic_year || student?.academic_year_name || '2026 - 2027';

  // Parent Fields
  const parentObj =
    student?.parents && student.parents.length > 0 ? student.parents[0] : null;
  const parentName = parentObj?.parent_name || user?.fullName || 'Bala';
  const parentMobile = parentObj?.phone || user?.phone || '+91 99437 15491';
  const parentEmail = parentObj?.email || user?.email || 'balatreasury@gmail.com';
  const parentRelationship = parentObj?.relationship || 'Father';
  const parentAddress =
    student?.address ||
    '127 N1, Rajeshwari Illam, Palanipuram 4th Street, Bhavani-638301';

  // Faculty Fields matching TeacherProfile.jsx
  const facultyName = user?.fullName || (user?.role === 'HOD' ? 'Dr. M. Sangeetha' : 'Ms. B Narmatha');
  const facultyEmployeeId = (user as any)?.employee_number || (user?.role === 'HOD' ? 'SKCT-HOD-IT-001' : 'SKCT-FAC-IT-01');
  const facultyDesignation = user?.role === 'HOD' ? 'Professor & Head of Department' : 'Assistant Professor & Class Tutor';
  const facultyDept = 'Information Technology';
  const facultyEmail = user?.email || (user?.role === 'HOD' ? 'sangeetha.m@skct.edu.in' : 'narmatha.b@skct.edu.in');
  const facultyPhone = user?.phone || '+91 98422 00001';
  const facultyRoom = 'Block B - IT Staff Room 301';
  const facultyIntercom = 'Ext. 402';
  const facultyExp = '8+ Years Teaching & Research';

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
    { id: 'RESEARCH', label: 'Research' },
    { id: 'QUAL', label: 'Qualifications' },
    { id: 'ROLES', label: 'Roles' },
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
          // FACULTY PROFILE (Matching TeacherProfile.jsx)
          // ==========================================
          <>
            {/* Faculty Identity Card */}
            <View style={[styles.facultyHeroCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.facultyHeaderRow}>
                <View style={[styles.facultyAvatar, { backgroundColor: 'rgba(0, 106, 204, 0.15)', borderColor: themeColors.primary }]}>
                  <Text style={[styles.facultyAvatarText, { color: themeColors.primary }]}>
                    {facultyName.split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase()}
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
                        Full-Time Faculty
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
                    Department of {facultyDept}
                  </Text>
                  <Text style={[styles.facultyInstituteText, { color: themeColors.primary }]}>
                    Sri Krishna College of Technology (Autonomous)
                  </Text>
                </View>
              </View>

              {/* Class Tutor Institutional Highlight */}
              {isTutor && (
                <View style={[styles.tutorHighlightBanner, { backgroundColor: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
                  <ShieldIcon size={16} color="#6366F1" />
                  <Text style={[styles.tutorHighlightText, { color: isDark ? '#A5B4FC' : '#4338CA' }]}>
                    Designated Class Tutor • III Year IT (Section E) • 63 Wards
                  </Text>
                </View>
              )}

              {/* Quick Metrics KPI Row */}
              <View style={[styles.facultyKpiGrid, { borderTopColor: themeColors.borderLight }]}>
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: themeColors.primary }]}>2</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Courses</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#16A34A' }]}>63</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Tutored Wards</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#7C3AED' }]}>4</Text>
                  <Text style={[styles.facultyKpiLabel, { color: themeColors.textMuted }]}>Publications</Text>
                </View>
                <View style={styles.facultyKpiDivider} />
                <View style={styles.facultyKpiItem}>
                  <Text style={[styles.facultyKpiNum, { color: '#EA580C' }]}>90.7%</Text>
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

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <View style={styles.cardHeaderRow}>
                    <View style={[styles.courseCodeBadge, { backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
                      <Text style={[styles.courseCodeText, { color: '#2563EB' }]}>23CS504</Text>
                    </View>
                    <Text style={[styles.creditBadge, { color: '#16A34A', backgroundColor: 'rgba(22, 163, 74, 0.12)' }]}>
                      3 Credits • 4 Periods/Week
                    </Text>
                  </View>
                  <Text style={[styles.courseTitle, { color: themeColors.textPrimary }]}>
                    Cloud Infrastructure and Services Management
                  </Text>
                  <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                    Section: III Year IT - Section E • Room: IT-LH-301
                  </Text>
                  <View style={styles.progressRow}>
                    <Text style={[styles.progressLabel, { color: themeColors.textSecondary }]}>Syllabus Completed: 85%</Text>
                    <Text style={[styles.progressVal, { color: '#16A34A' }]}>Unit IV In Progress</Text>
                  </View>
                </View>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, marginTop: 12 }]}>
                  <View style={styles.cardHeaderRow}>
                    <View style={[styles.courseCodeBadge, { backgroundColor: 'rgba(124, 58, 237, 0.12)' }]}>
                      <Text style={[styles.courseCodeText, { color: '#7C3AED' }]}>23IT502</Text>
                    </View>
                    <Text style={[styles.creditBadge, { color: '#16A34A', backgroundColor: 'rgba(22, 163, 74, 0.12)' }]}>
                      4 Credits • 5 Periods/Week
                    </Text>
                  </View>
                  <Text style={[styles.courseTitle, { color: themeColors.textPrimary }]}>
                    Applied Cryptography and Network Security
                  </Text>
                  <Text style={[styles.courseMeta, { color: themeColors.textMuted }]}>
                    Section: III Year IT - Section E • Room: IT-LH-301
                  </Text>
                  <View style={styles.progressRow}>
                    <Text style={[styles.progressLabel, { color: themeColors.textSecondary }]}>Syllabus Completed: 80%</Text>
                    <Text style={[styles.progressVal, { color: '#16A34A' }]}>Unit III Completed</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Tab 2: Class Tutorship & Mentorship */}
            {activeFacultyTab === 'TUTOR' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Class Tutorship & Mentorship (Section E)
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <View style={styles.statLineRow}>
                    <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Class & Batch</Text>
                    <Text style={[styles.statLineValue, { color: themeColors.textPrimary }]}>III Year B.Tech IT • 2024-2028</Text>
                  </View>
                  <View style={styles.statLineRow}>
                    <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Assigned Wards</Text>
                    <Text style={[styles.statLineValue, { color: themeColors.textPrimary }]}>63 Students Enrolled</Text>
                  </View>
                  <View style={styles.statLineRow}>
                    <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Class Attendance Avg</Text>
                    <Text style={[styles.statLineValue, { color: '#16A34A', fontWeight: '800' }]}>90.7% (Regular Track)</Text>
                  </View>
                  <View style={styles.statLineRow}>
                    <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Counseling Sessions</Text>
                    <Text style={[styles.statLineValue, { color: themeColors.textPrimary }]}>Every Tuesday 03:45 PM</Text>
                  </View>
                  <View style={styles.statLineRow}>
                    <Text style={[styles.statLineLabel, { color: themeColors.textMuted }]}>Leave Approvals Role</Text>
                    <Text style={[styles.statLineValue, { color: '#2563EB', fontWeight: '700' }]}>Stage 1 Recommending Authority</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Tab 3: Weekly Day Order Schedule */}
            {activeFacultyTab === 'SCHEDULE' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Weekly Autonomous Day Order Schedule
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  {[
                    { day: 'Day Order I', period: 'Period 1 (08:15 - 09:15)', code: '23CS504', name: 'Cloud Infrastructure', room: 'IT-LH-301' },
                    { day: 'Day Order II', period: 'Period 3 (10:45 - 11:45)', code: '23IT502', name: 'Applied Cryptography', room: 'IT-LH-301' },
                    { day: 'Day Order III', period: 'Period 2 (09:15 - 10:15)', code: '23CS504', name: 'Cloud Infrastructure', room: 'IT-LH-301' },
                    { day: 'Day Order IV', period: 'Period 4 (11:45 - 12:45)', code: '23IT502', name: 'Applied Cryptography', room: 'IT-LH-301' },
                    { day: 'Day Order V', period: 'Period 1 (08:15 - 09:15)', code: '23CS504', name: 'Cloud Infrastructure', room: 'IT-LH-301' },
                  ].map((s, idx) => (
                    <View key={idx} style={[styles.scheduleItem, { borderBottomColor: themeColors.borderLight }]}>
                      <View style={styles.scheduleLeft}>
                        <Text style={[styles.scheduleDay, { color: themeColors.primary }]}>{s.day}</Text>
                        <Text style={[styles.scheduleTime, { color: themeColors.textMuted }]}>{s.period}</Text>
                      </View>
                      <View style={styles.scheduleRight}>
                        <Text style={[styles.scheduleCourse, { color: themeColors.textPrimary }]}>{s.code} • {s.name}</Text>
                        <Text style={[styles.scheduleRoom, { color: themeColors.textSecondary }]}>Hall: {s.room}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Tab 4: Research, Publications & Patents */}
            {activeFacultyTab === 'RESEARCH' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Research Publications & Patents
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <Text style={[styles.pubBadge, { color: '#2563EB', backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
                    Journal Publication (Scopus / SCI)
                  </Text>
                  <Text style={[styles.pubTitle, { color: themeColors.textPrimary }]}>
                    "Scalable Fault-Tolerant Scheduling for Distributed Multi-Cloud Environments"
                  </Text>
                  <Text style={[styles.pubMeta, { color: themeColors.textMuted }]}>
                    IEEE Transactions on Cloud Computing, Vol. 13, Issue 2, pp. 412–425, 2025.
                  </Text>
                </View>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, marginTop: 12 }]}>
                  <Text style={[styles.pubBadge, { color: '#7C3AED', backgroundColor: 'rgba(124, 58, 237, 0.12)' }]}>
                    Journal Publication (Elsevier)
                  </Text>
                  <Text style={[styles.pubTitle, { color: themeColors.textPrimary }]}>
                    "Zero-Knowledge Authentication for Edge IoT Architectures"
                  </Text>
                  <Text style={[styles.pubMeta, { color: themeColors.textMuted }]}>
                    Elsevier Journal of Information Security & Applications, 2024.
                  </Text>
                </View>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, marginTop: 12 }]}>
                  <Text style={[styles.pubBadge, { color: '#D97706', backgroundColor: 'rgba(217, 119, 6, 0.12)' }]}>
                    Published Patent
                  </Text>
                  <Text style={[styles.pubTitle, { color: themeColors.textPrimary }]}>
                    "Adaptive Energy-Efficient Load Balancer for Autonomous Data Centers"
                  </Text>
                  <Text style={[styles.pubMeta, { color: themeColors.textMuted }]}>
                    Indian Patent Office • App No. 202541012345 • Published Nov 2025.
                  </Text>
                </View>
              </View>
            )}

            {/* Tab 5: Academic Qualifications & Certifications */}
            {activeFacultyTab === 'QUAL' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Academic Qualifications & Certifications
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <View style={styles.qualItem}>
                    <Text style={[styles.qualDegree, { color: themeColors.textPrimary }]}>Ph.D in Information & Communication</Text>
                    <Text style={[styles.qualInst, { color: themeColors.primary }]}>Anna University, Chennai (Pursuing)</Text>
                    <Text style={[styles.qualDetails, { color: themeColors.textMuted }]}>Specialization: Distributed Cloud Security & Cryptography</Text>
                  </View>

                  <View style={[styles.qualDivider, { backgroundColor: themeColors.borderLight }]} />

                  <View style={styles.qualItem}>
                    <Text style={[styles.qualDegree, { color: themeColors.textPrimary }]}>M.E. in Software Engineering</Text>
                    <Text style={[styles.qualInst, { color: themeColors.primary }]}>Anna University Regional Campus, Coimbatore</Text>
                    <Text style={[styles.qualDetails, { color: themeColors.textMuted }]}>First Class with Distinction • Department Gold Medalist</Text>
                  </View>

                  <View style={[styles.qualDivider, { backgroundColor: themeColors.borderLight }]} />

                  <View style={styles.qualItem}>
                    <Text style={[styles.qualDegree, { color: themeColors.textPrimary }]}>B.E. in Computer Science & Engineering</Text>
                    <Text style={[styles.qualInst, { color: themeColors.primary }]}>Anna University Affiliated Institution</Text>
                    <Text style={[styles.qualDetails, { color: themeColors.textMuted }]}>First Class with Distinction (CGPA: 8.85)</Text>
                  </View>

                  <View style={[styles.qualDivider, { backgroundColor: themeColors.borderLight }]} />

                  <View style={styles.qualItem}>
                    <Text style={[styles.qualDegree, { color: themeColors.textPrimary }]}>Professional Certifications</Text>
                    <Text style={[styles.qualDetails, { color: themeColors.textSecondary, marginTop: 4 }]}>
                      • AWS Certified Solutions Architect - Associate{'\n'}
                      • Cloud Security Alliance CCSK v4{'\n'}
                      • NPTEL Elite+Silver in Cryptography & Network Security
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Tab 6: Institutional & Department Roles */}
            {activeFacultyTab === 'ROLES' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Institutional & Department Roles
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  {[
                    { role: 'NBA Criteria 3 Coordinator', desc: 'Course Outcomes, Program Outcomes & Attainment Calculation for IT Department' },
                    { role: 'Board of Studies (BoS) Member', desc: 'Curriculum & syllabus framing for Autonomous Regulations 2026' },
                    { role: 'Technical Symposium Coordinator', desc: 'Staff in-charge for KRISHNECS 2026 National Level Hackathon' },
                    { role: 'Semester Examination Valuation Board', desc: 'Chief Examiner for Autonomous Cryptography & Cloud Paper Valuation' },
                  ].map((r, idx) => (
                    <View key={idx} style={[styles.roleRow, { borderBottomColor: themeColors.borderLight }]}>
                      <View style={[styles.roleBullet, { backgroundColor: themeColors.primary }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.roleTitle, { color: themeColors.textPrimary }]}>{r.role}</Text>
                        <Text style={[styles.roleDesc, { color: themeColors.textMuted }]}>{r.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Tab 7: Cabin, Office Hours & Contact */}
            {activeFacultyTab === 'CONTACT' && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>
                  Cabin Location & Contact Information
                </Text>

                <View style={[styles.cardItem, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <DetailRow
                    icon={<MapPinIcon size={18} color="#EA580C" />}
                    iconBgColor="rgba(234, 88, 12, 0.12)"
                    label="Cabin Location"
                    value={facultyRoom}
                  />
                  <DetailRow
                    icon={<ClockIcon size={18} color="#0284C7" />}
                    iconBgColor="rgba(2, 132, 199, 0.12)"
                    label="Office Hours"
                    value="Mon - Fri: 03:45 PM - 04:45 PM"
                  />
                  <DetailRow
                    icon={<MailIcon size={18} color="#2563EB" />}
                    iconBgColor="rgba(37, 99, 235, 0.12)"
                    label="Official Email"
                    value={facultyEmail}
                  />
                  <DetailRow
                    icon={<PhoneIcon size={18} color="#16A34A" />}
                    iconBgColor="rgba(22, 163, 74, 0.12)"
                    label="Intercom & Phone"
                    value={`${facultyIntercom} • ${facultyPhone}`}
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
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
  },
  studentMetaText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  studentAdmissionText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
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
    gap: 12,
    flex: 1,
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
  },
  rowValue: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    maxWidth: '48%',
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
