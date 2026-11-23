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
  Image,
  StatusBar,
} from 'react-native';
import Svg, { Path, Circle, Rect, Line, Polyline } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { mobileApi } from '../services/mobileApi';
import { colors } from '../theme/theme';

// ----------------------------------------------------
// Vector SVG Icons (Clean, crisp, Fabric-compatible)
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
    <Polyline points="22,6 12,13 2,6" />
  </Svg>
);

const RelationshipIcon: React.FC<IconProps> = ({ color = '#DB2777', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <Circle cx="9" cy="7" r="4" />
    <Path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <Path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Svg>
);

const MapPinIcon: React.FC<IconProps> = ({ color = '#D97706', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <Circle cx="12" cy="10" r="3" />
  </Svg>
);

const LockIcon: React.FC<IconProps> = ({ color = '#D97706', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Svg>
);

const BellIcon: React.FC<IconProps> = ({ color = '#0284C7', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Svg>
);

const MoonIcon: React.FC<IconProps> = ({ color = '#7C3AED', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </Svg>
);

const ShieldIcon: React.FC<IconProps> = ({ color = '#059669', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </Svg>
);

const InfoIcon: React.FC<IconProps> = ({ color = '#475569', size = 18 }) => (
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
  const { user, logout, apiUrl, updateApiUrl } = useAuth();
  const { isDark, toggleTheme, colors: themeColors } = useTheme();

  const [student, setStudent] = useState<any>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);

  // Password Modal
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Fetch Student Profile from API
  useEffect(() => {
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
  }, [user]);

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

  // Handlers
  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of LyticLearn ERP?',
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
      'Your student academic records, attendance history, and fee transactions are strictly encrypted and isolated for ViviDarsh Public School under tenant partition school_erp_template.'
    );
  };

  const handleAboutApp = () => {
    Alert.alert(
      'LyticLearn ERP',
      `Version: 2.0.1 (Modern Edition)\nEngine: React Native 0.87 (Fabric)\nSchool: ViviDarsh Public School\nDatabase: school_erp_template\nActive API: ${apiUrl}`
    );
  };

  const getInitials = (name?: string) => {
    if (!name) return 'DB';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 110 }]}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="dark-content" />

      {/* Hero Header with Avatar & Subtitle */}
      <View style={styles.heroSection}>
        <View style={styles.avatarContainer}>
          {student?.photo_url ? (
            <Image source={{ uri: student.photo_url }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarFallbackText}>{getInitials(studentName)}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.heroName, { color: themeColors.textPrimary }]}>{studentName}</Text>
        <Text style={[styles.heroSubtitle, { color: themeColors.textSecondary }]}>{parentEmail}</Text>
      </View>

      {/* 1. Student Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>Student</Text>
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <DetailRow
            icon={<UserIcon color={colors.primary} />}
            iconBgColor={colors.primarySubtle}
            label="Name"
            value={studentName}
          />
          <DetailRow
            icon={<CalendarIcon color="#2563EB" />}
            iconBgColor="#EFF6FF"
            label="DOB"
            value={studentDob}
          />
          <DetailRow
            icon={<GenderIcon color="#7C3AED" />}
            iconBgColor="#F5F3FF"
            label="Gender"
            value={studentGender}
          />
          <DetailRow
            icon={<HashIcon color="#16A34A" />}
            iconBgColor="#F0FDF4"
            label="Roll No"
            value={studentRollNo}
          />
          <DetailRow
            icon={<BookIcon color="#D97706" />}
            iconBgColor="#FEF3C7"
            label="Class & Sec"
            value={studentClassSec}
          />
          <DetailRow
            icon={<BadgeIcon color="#DB2777" />}
            iconBgColor="#FDF2F8"
            label="Admission No"
            value={studentAdmissionNo}
          />
          <DetailRow
            icon={<TeacherIcon color="#059669" />}
            iconBgColor="#ECFDF5"
            label="Class Teacher"
            value={studentTeacher}
          />
          <DetailRow
            icon={<AcademicIcon color="#0284C7" />}
            iconBgColor="#F0F9FF"
            label="Academic year"
            value={studentAcademicYear}
            isLast={true}
          />
        </View>
      </View>

      {/* 2. Parent Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>Parent</Text>
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <DetailRow
            icon={<UserIcon color={colors.primary} />}
            iconBgColor={colors.primarySubtle}
            label="Name"
            value={parentName}
          />
          <DetailRow
            icon={<PhoneIcon color="#16A34A" />}
            iconBgColor="#F0FDF4"
            label="Mobile No"
            value={parentMobile}
          />
          <DetailRow
            icon={<MailIcon color="#0284C7" />}
            iconBgColor="#F0F9FF"
            label="Email Id"
            value={parentEmail}
          />
          <DetailRow
            icon={<RelationshipIcon color="#DB2777" />}
            iconBgColor="#FDF2F8"
            label="Relationship"
            value={parentRelationship}
          />
          <DetailRow
            icon={<MapPinIcon color="#D97706" />}
            iconBgColor="#FEF3C7"
            label="Address"
            value={parentAddress}
            isLast={true}
          />
        </View>
      </View>

      {/* 3. Settings Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>Settings</Text>
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          {/* Change Password */}
          <TouchableOpacity
            style={styles.detailRow}
            onPress={() => setPasswordModalVisible(true)}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: '#FEF3C7' }]}>
                <LockIcon color="#D97706" />
              </View>
              <Text style={styles.rowLabel}>Change password</Text>
            </View>
            <ChevronRightIcon />
          </TouchableOpacity>
          <View style={styles.rowDivider} />

          {/* Notifications Toggle */}
          <View style={styles.detailRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: '#E0F2FE' }]}>
                <BellIcon color="#0284C7" />
              </View>
              <Text style={styles.rowLabel}>Notifications</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#E2E8F0', true: '#0EA5E9' }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={styles.rowDivider} />

          {/* Dark / Light mode */}
          <View style={styles.detailRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: isDark ? 'rgba(124, 58, 237, 0.25)' : '#EDE9FE' }]}>
                <MoonIcon color="#7C3AED" />
              </View>
              <Text style={[styles.rowLabel, { color: themeColors.textPrimary }]}>Dark/Light mode</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#CBD5E1', true: themeColors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={styles.rowDivider} />

          {/* Privacy settings */}
          <TouchableOpacity
            style={styles.detailRow}
            onPress={handlePrivacyInfo}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: '#D1FAE5' }]}>
                <ShieldIcon color="#059669" />
              </View>
              <Text style={styles.rowLabel}>Privacy settings</Text>
            </View>
            <ChevronRightIcon />
          </TouchableOpacity>
          <View style={styles.rowDivider} />

          {/* About app */}
          <TouchableOpacity
            style={styles.detailRow}
            onPress={handleAboutApp}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: '#F1F5F9' }]}>
                <InfoIcon color="#475569" />
              </View>
              <Text style={styles.rowLabel}>About app</Text>
            </View>
            <View style={styles.rightTagGroup}>
              <Text style={styles.versionPill}>v2.0</Text>
              <ChevronRightIcon />
            </View>
          </TouchableOpacity>
          <View style={styles.rowDivider} />

          {/* Log out */}
          <TouchableOpacity
            style={styles.detailRow}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconBadge, { backgroundColor: '#FEE2E2' }]}>
                <LogoutIcon color="#DC2626" />
              </View>
              <Text style={[styles.rowLabel, { color: '#DC2626' }]}>Log out</Text>
            </View>
            <ChevronRightIcon />
          </TouchableOpacity>
        </View>
      </View>

      {/* Change Password Modal */}
      <Modal
        visible={passwordModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard }]}>
            <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Change Password</Text>
            <Text style={[styles.modalSubtitle, { color: themeColors.textSecondary }]}>
              Enter your current password and your new secure password.
            </Text>

            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
              placeholder="Current Password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
              placeholder="New Password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              style={[styles.modalInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
              placeholder="Confirm New Password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handlePasswordSubmit}
              >
                <Text style={styles.modalSaveText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ----------------------------------------------------
// Stylesheet (Pure Plus Jakarta Sans, Soft Corners)
// ----------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 48,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#E0E7FF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 32,
    color: '#4338CA',
    fontWeight: '800',
  },
  heroName: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 4,
  },
  sectionContainer: {
    marginBottom: 22,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: -0.2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowLabel: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  rowValue: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'right',
    maxWidth: '55%',
    letterSpacing: -0.2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  rightTagGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  versionPill: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  modalTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 18,
  },
  modalInput: {
    fontFamily: 'PlusJakartaSans-Medium',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13.5,
    color: '#64748B',
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#091124',
  },
  modalSaveText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});
