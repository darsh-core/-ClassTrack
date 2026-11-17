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
}: HamburgerDrawerProps) {
  const insets = useSafeAreaInsets();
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

  // The 9 items for student
  const studentMenuItems: MenuItem[] = [
    {
      key: 'attendance',
      label: 'Attendance',
      icon: require('../../assets/attendance icon.png'),
    },
    {
      key: 'fees',
      label: 'Fees payments',
      icon: require('../../assets/fees icon.png'),
    },
    {
      key: 'homework',
      label: 'Homeworks',
      icon: require('../../assets/homework icon.png'),
    },
    {
      key: 'leaves',
      label: 'Leave Intimation',
      icon: require('../../assets/leave icon.png'),
    },
    {
      key: 'marksheet',
      label: 'Marks',
      icon: require('../../assets/marksheet icon.png'),
    },
    {
      key: 'profile',
      label: 'Profile',
      icon: require('../../assets/profile icon.png'),
    },
    {
      key: 'announcements',
      label: 'School Announcements',
      icon: require('../../assets/announcement icon.png'),
    },
    {
      key: 'calendar',
      label: 'School calender/Holidays',
      icon: require('../../assets/holiday icon.png'),
    },
    {
      key: 'timetable',
      label: 'Timetable',
      icon: require('../../assets/timetable icon.png'),
    },
  ];

  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL';
  const isHod = role === 'HOD';

  let menuItems: MenuItem[] = studentMenuItems;
  let sectionTitle = 'Navigation Menu';

  if (isAdmin) {
    menuItems = adminMenuItems;
    sectionTitle = 'Admin Management';
  } else if (isHod) {
    menuItems = hodMenuItems;
    sectionTitle = 'Department Portal (IT)';
  }

  const displayName = isAdmin || isHod
    ? (userName || (isHod ? 'Dr T Rajesh Kumar' : 'Administrator'))
    : studentName;

  const displaySubtitle = isAdmin
    ? `${instituteName || 'Sri Krishna College of Technology'} • Admin`
    : isHod
    ? `${instituteName || 'SKCT'} • Head of Department`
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
            {
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <View style={styles.safeArea}>
            {/* Drawer Header with Top Inset */}
            <View style={[styles.drawerHeader, { paddingTop: topInset + 14 }]}>
              <View style={styles.headerLeft}>
                <View style={styles.avatarMini}>
                  <Text style={styles.avatarMiniText}>
                    {displayInitial}
                  </Text>
                </View>
                <View style={styles.headerInfo}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Text style={styles.userClass} numberOfLines={1}>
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
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Menu Items */}
            <ScrollView
              style={styles.menuScroll}
              contentContainerStyle={styles.menuContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.menuSectionHeader}>{sectionTitle}</Text>

              {menuItems.map((item) => (
                <TouchableOpacity
                  key={item.key}
                  style={styles.menuRow}
                  onPress={() => handleSelect(item.key)}
                  activeOpacity={0.75}
                >
                  <View style={styles.menuIconContainer}>
                    <Image
                      source={item.icon}
                      style={styles.menuIconImage}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <Text style={styles.chevronArrow}>›</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Bottom Sign Out Button with Bottom Inset */}
            <View style={[styles.drawerFooter, { paddingBottom: bottomInset + 14 }]}>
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
