import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
  TouchableWithoutFeedback,
  StatusBar,
  Platform,
  Easing,
  Image,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(width * 0.8, 330);

const logoutIcon = require('../../assets/logout icon.png');

interface MenuItem {
  key: string;
  label: string;
  icon: ImageSourcePropType;
  badge?: string;
}

interface HamburgerDrawerProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (screen: string) => void;
  onSignOut: () => void;
  studentName?: string;
  studentClass?: string;
  role?: string;
  userName?: string;
  instituteName?: string;
  isClassTutor?: boolean;
}

export default function HamburgerDrawer({
  visible,
  onClose,
  onNavigate,
  onSignOut,
  studentName = 'Darshini B',
  studentClass = 'Class 10 • Section A',
  role,
  userName,
  instituteName,
  isClassTutor,
}: HamburgerDrawerProps) {
  const insets = useSafeAreaInsets();
  const { isDark, colors: themeColors, toggleTheme } = useTheme();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 0
  );
  const bottomInset = Math.max(
    insets.bottom,
    Platform.OS === 'android' ? 24 : 16
  );

  const [modalVisible, setModalVisible] = useState(visible);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH - 20)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const hasAnimatedOpenRef = useRef(false);

  // Admin Menu Items (18 items exactly as requested)
  const adminMenuItems: MenuItem[] = [
    { key: 'attendance', label: 'Student Attendance', icon: require('../../assets/attendance icon.png') },
    { key: 'faculty_attendance', label: 'Faculty Attendance', icon: require('../../assets/attendance filled icon.png') },
    { key: 'timetable', label: 'Timetable', icon: require('../../assets/timetable icon.png') },
    { key: 'calendar', label: 'Academic Calender', icon: require('../../assets/holiday icon.png') },
    { key: 'classes_sections', label: 'Class & Section', icon: require('../../assets/school icon.png') },
    { key: 'student_roster', label: 'Student roster', icon: require('../../assets/profile icon.png') },
    { key: 'reports', label: 'Reports', icon: require('../../assets/marksheet icon.png') },
    { key: 'announcements', label: 'Announcements', icon: require('../../assets/announcement icon.png') },
    { key: 'examinations', label: 'Examination', icon: require('../../assets/marksheet icon.png') },
    { key: 'results', label: 'Results', icon: require('../../assets/marksheet logo.jpg') },
    { key: 'parents', label: 'Parents', icon: require('../../assets/profile filled icon.png') },
    { key: 'fees', label: 'Fees', icon: require('../../assets/fees icon.png') },
    { key: 'leaves', label: 'Leave Requests', icon: require('../../assets/leave icon.png') },
    { key: 'students', label: 'Students', icon: require('../../assets/school icon.png') },
    { key: 'teachers', label: 'Teachers', icon: require('../../assets/profile icon.png') },
    { key: 'dashboard', label: 'Dashboard', icon: require('../../assets/home icon.png') },
    { key: 'profile', label: 'Settings', icon: require('../../assets/profile icon.png') },
    { key: 'notifications', label: 'Notification', icon: require('../../assets/announcement icon.png') },
  ];

  // HOD Menu Items (17 items exactly as requested)
  const hodMenuItems: MenuItem[] = [
    { key: 'attendance', label: 'Student Attendance', icon: require('../../assets/attendance icon.png') },
    { key: 'faculty_attendance', label: 'Faculty Attendance', icon: require('../../assets/attendance filled icon.png') },
    { key: 'timetable', label: 'Timetable', icon: require('../../assets/timetable icon.png') },
    { key: 'classes_sections', label: 'Class & Section', icon: require('../../assets/school icon.png') },
    { key: 'student_roster', label: 'Student roster', icon: require('../../assets/profile icon.png') },
    { key: 'reports', label: 'Reports', icon: require('../../assets/marksheet icon.png') },
    { key: 'announcements', label: 'Announcements', icon: require('../../assets/announcement icon.png') },
    { key: 'examinations', label: 'Examination', icon: require('../../assets/marksheet icon.png') },
    { key: 'results', label: 'Results', icon: require('../../assets/marksheet logo.jpg') },
    { key: 'parents', label: 'Parents', icon: require('../../assets/profile filled icon.png') },
    { key: 'leaves', label: 'Leave Requests & Approval', icon: require('../../assets/leave icon.png') },
    { key: 'students', label: 'Students', icon: require('../../assets/school icon.png') },
    { key: 'teachers', label: 'Teachers', icon: require('../../assets/profile icon.png') },
    { key: 'dashboard', label: 'Dashboard', icon: require('../../assets/home icon.png') },
    { key: 'profile', label: 'Settings', icon: require('../../assets/profile icon.png') },
    { key: 'notifications', label: 'Notification', icon: require('../../assets/announcement icon.png') },
    { key: 'calendar', label: 'Academic Calender', icon: require('../../assets/holiday icon.png') },
  ];

  // Teacher Menu Items (matching web teacherItems)
  const teacherMenuItems: MenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: require('../../assets/home icon.png') },
    { key: 'classroom', label: 'Digital Classroom', icon: require('../../assets/homework icon.png') },
    { key: 'attendance', label: 'Student Attendance', icon: require('../../assets/attendance icon.png') },
    { key: 'timetable', label: 'Timetable', icon: require('../../assets/timetable icon.png') },
    { key: 'calendar', label: 'Academic Calendar', icon: require('../../assets/holiday icon.png') },
    { key: 'examinations', label: 'Examinations & Marks', icon: require('../../assets/marksheet icon.png') },
    { key: 'results', label: 'Results & Grade Sheet', icon: require('../../assets/marksheet logo.jpg') },
    { key: 'leaves', label: 'Leave Requests', icon: require('../../assets/leave icon.png') },
    { key: 'student_roster', label: 'Student Roster', icon: require('../../assets/profile icon.png') },
    { key: 'parents', label: 'Parents Directory', icon: require('../../assets/profile filled icon.png') },
    { key: 'reports', label: 'Reports & Export', icon: require('../../assets/marksheet icon.png') },
    { key: 'announcements', label: 'Announcements', icon: require('../../assets/announcement icon.png') },
    { key: 'profile', label: 'My Faculty Profile', icon: require('../../assets/profile icon.png') },
  ];

  // The student items (matching web studentItems)
  const studentMenuItems: MenuItem[] = [
    { key: 'dashboard', label: 'Dashboard', icon: require('../../assets/home icon.png') },
    { key: 'attendance', label: 'Attendance', icon: require('../../assets/attendance icon.png') },
    { key: 'calendar', label: 'Academic Calender', icon: require('../../assets/holiday icon.png') },
    { key: 'timetable', label: 'Timetable', icon: require('../../assets/timetable icon.png') },
    { key: 'examinations', label: 'Exams', icon: require('../../assets/marksheet icon.png') },
    { key: 'results', label: 'Results', icon: require('../../assets/marksheet logo.jpg') },
    { key: 'fees', label: 'Fee', icon: require('../../assets/fees icon.png') },
    { key: 'classroom', label: 'Digital Classroom', icon: require('../../assets/homework icon.png') },
    { key: 'leaves', label: 'Leave Approvals', icon: require('../../assets/leave icon.png') },
    { key: 'announcements', label: 'Announcements', icon: require('../../assets/announcement icon.png') },
    { key: 'profile', label: 'Student profile', icon: require('../../assets/profile icon.png') },
  ];

  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL';
  const isHod = role === 'HOD';
  const isTeacher = role === 'TEACHER';

  let menuItems: MenuItem[] = studentMenuItems;
  let sectionTitle = 'Student Portal';

  if (isAdmin) {
    menuItems = adminMenuItems;
    sectionTitle = 'Admin Management';
  } else if (isHod) {
    menuItems = hodMenuItems;
    sectionTitle = 'Department Portal (IT)';
  } else if (isTeacher) {
    const isTutor = Boolean(isClassTutor || (userName || '').toLowerCase().includes('narmatha'));
    menuItems = teacherMenuItems.filter((item) => {
      // Parent directory should appear only for tutors
      if (item.key === 'parents') return isTutor;
      return true;
    });
    sectionTitle = 'Faculty Portal';
  }

  const displayName = isAdmin || isHod || isTeacher
    ? (userName || (isHod ? 'Dr T Rajesh Kumar' : isTeacher ? 'Ms. B Narmatha' : 'Administrator'))
    : studentName;

  const displaySubtitle = isAdmin
    ? `${instituteName || 'Sri Krishna College of Technology'} • Admin`
    : isHod
    ? `${instituteName || 'SKCT'} • Head of Department`
    : isTeacher
    ? `${instituteName || 'SKCT'} • Faculty Instructor`
    : studentClass;

  const displayInitial = (displayName?.charAt(0) || (isHod ? 'R' : 'A')).toUpperCase();

  const animateOpen = () => {
    if (hasAnimatedOpenRef.current) return;
    hasAnimatedOpenRef.current = true;

    slideAnim.setValue(-DRAWER_WIDTH - 20);
    fadeAnim.setValue(0);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 320,
        easing: Easing.bezier(0.16, 1, 0.3, 1), // Apple / Material decelerate curve
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateClose = (callback?: () => void) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH - 20,
        duration: 250,
        easing: Easing.bezier(0.4, 0, 1, 1), // Accelerate out
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        isClosingRef.current = false;
        hasAnimatedOpenRef.current = false;
        setModalVisible(false);
        onClose();
        if (callback) {
          callback();
        }
      }
    });
  };

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      hasAnimatedOpenRef.current = false;
      slideAnim.setValue(-DRAWER_WIDTH - 20);
      fadeAnim.setValue(0);
      setModalVisible(true);
      // Fallback in case onShow doesn't fire immediately
      requestAnimationFrame(() => {
        animateOpen();
      });
    } else if (modalVisible && !isClosingRef.current) {
      animateClose();
    }
  }, [visible]);

  const handleSelect = (key: string) => {
    animateClose(() => {
      onNavigate(key);
    });
  };

  const handleSignOutPress = () => {
    animateClose(() => {
      onSignOut();
    });
  };

  if (!modalVisible) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={modalVisible}
      animationType="none"
      onRequestClose={() => animateClose()}
      onShow={animateOpen}
      statusBarTranslucent
      hardwareAccelerated
    >
      <View style={styles.modalOverlay}>
        {/* Semi-transparent Backdrop with Smooth Fade */}
        <TouchableWithoutFeedback onPress={() => animateClose()}>
          <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
        </TouchableWithoutFeedback>

        {/* Drawer Panel Sliding Smoothly from Left with Decelerate Curve */}
        <Animated.View
          style={[
            styles.drawerContainer,
            { backgroundColor: themeColors.bgCard },
            {
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <View style={[styles.safeArea, { backgroundColor: themeColors.bgCard }]}>
            {/* Drawer Header with Top Inset */}
            <View style={[styles.drawerHeader, { paddingTop: topInset + 14, backgroundColor: themeColors.primaryDeep }]}>
              <View style={styles.headerLeft}>
                <View style={[styles.avatarMini, { backgroundColor: themeColors.l40 }]}>
                  <Text style={[styles.avatarMiniText, { color: themeColors.d60 }]}>
                    {displayInitial}
                  </Text>
                </View>
                <View style={styles.headerInfo}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Text style={[styles.userClass, { color: themeColors.l40 }]} numberOfLines={1}>
                    {displaySubtitle}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => animateClose()}
                style={styles.closeBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.closeBtnText}>X</Text>
              </TouchableOpacity>
            </View>

            {/* Menu Items */}
            <ScrollView
              style={[styles.menuScroll, { backgroundColor: themeColors.bgCard }]}
              contentContainerStyle={styles.menuContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.menuSectionHeader, { color: themeColors.primary }]}>{sectionTitle}</Text>

              {menuItems.map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.menuRow, { borderBottomColor: themeColors.borderLight }]}
                  onPress={() => handleSelect(item.key)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.menuIconContainer, { backgroundColor: themeColors.bgSecondary }]}>
                    <Image
                      source={item.icon}
                      style={[styles.menuIconImage, isDark && { tintColor: themeColors.l40 }]}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={[styles.menuLabel, { color: themeColors.textPrimary }]}>{item.label}</Text>
                  <Text style={[styles.chevronArrow, { color: themeColors.textMuted }]}>›</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Bottom Theme Toggle & Sign Out Button with Bottom Inset */}
            <View style={[styles.drawerFooter, { paddingBottom: bottomInset + 14, backgroundColor: themeColors.bgCard, borderTopColor: themeColors.border }]}>
              {/* Theme Toggle Button */}
              <TouchableOpacity
                style={[
                  styles.themeToggleBtn,
                  {
                    backgroundColor: themeColors.bgSecondary,
                    borderColor: themeColors.border,
                  },
                ]}
                onPress={toggleTheme}
                activeOpacity={0.7}
              >
                <Text style={[styles.themeToggleText, { color: themeColors.primary, fontWeight: '800', marginRight: 6 }]}>
                  {isDark ? '[LIGHT]' : '[DARK]'}
                </Text>
                <Text style={[styles.themeToggleText, { color: themeColors.textPrimary }]}>
                  {isDark ? 'Light Theme' : 'Dark Theme'}
                </Text>
                <View style={[styles.modeBadge, { backgroundColor: themeColors.primary }]}>
                  <Text style={styles.modeBadgeText}>{isDark ? 'Dark' : 'Light'}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={handleSignOutPress}
                activeOpacity={0.8}
              >
                <Image
                  source={logoutIcon}
                  style={styles.signOutIconImage}
                  resizeMode="contain"
                />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  drawerContainer: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 24,
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#0F172A',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarMini: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarMiniText: {
    color: '#0F172A',
    fontWeight: '900',
    fontSize: 18,
  },
  headerInfo: {
    flex: 1,
  },
  userName: {
    fontFamily: 'PlusJakartaSans-Bold',
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  userClass: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    paddingVertical: 12,
  },
  menuSectionHeader: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 8,
    marginTop: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  menuIconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuIconImage: {
    width: 24,
    height: 24,
    tintColor: '#1E293B',
  },
  menuLabel: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chevronArrow: {
    fontSize: 20,
    color: colors.textMuted,
    fontWeight: '700',
  },
  drawerFooter: {
    paddingTop: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: '#F8FAFC',
    gap: 10,
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  themeToggleIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  themeToggleText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '700',
  },
  modeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modeBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  signOutIconImage: {
    width: 20,
    height: 20,
    marginRight: 8,
    tintColor: '#DC2626',
  },
  signOutText: {
    fontFamily: 'PlusJakartaSans-Bold',
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
});
