import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  LogBox,
  Modal,
  Linking,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

LogBox.ignoreAllLogs(true);
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { mobileApi, subscribeNetworkStatus } from './src/services/mobileApi';
import BottomTabBar from './src/components/BottomTabBar';
import HamburgerDrawer from './src/components/HamburgerDrawer';
import MovingGradientBackground from './src/components/MovingGradientBackground';
import AppInProgressView from './src/components/AppInProgressView';
import { colors, shadows } from './src/theme/theme';

// Screens
import OnboardingScreen from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import StudentsScreen from './src/screens/StudentsScreen';
import TeachersScreen from './src/screens/TeachersScreen';
import AttendanceScreen from './src/screens/AttendanceScreen';
import TimetableScreen from './src/screens/TimetableScreen';
import HomeworkScreen from './src/screens/HomeworkScreen';
import FeesScreen from './src/screens/FeesScreen';
import AnnouncementsScreen from './src/screens/AnnouncementsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import MarksheetScreen from './src/screens/MarksheetScreen';
import LeaveScreen from './src/screens/LeaveScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import EventsScreen from './src/screens/EventsScreen';
import FacultyAttendanceScreen from './src/screens/FacultyAttendanceScreen';
import ClassSectionScreen from './src/screens/ClassSectionScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import ParentsScreen from './src/screens/ParentsScreen';
import ExaminationsScreen from './src/screens/ExaminationsScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import StudentRosterScreen from './src/screens/StudentRosterScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import ClassroomScreen from './src/screens/ClassroomScreen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HEADER_HEIGHT = 124;
const CURVE_WIDTH = SCREEN_WIDTH * 2.7;
const CURVE_RADIUS = CURVE_WIDTH / 2;

const TRIAL_ALLOWED_TABS = new Set([
  'dashboard',
  'calendar',
  'attendance',
  'timetable',
  'parents',
  'reports',
  'profile',
  'notifications',
  'student_roster',
]);

function MainNavigator() {
  const { user, token, isTrial, logout } = useAuth();
  const { isDark, colors: themeColors } = useTheme();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [onboardingChecked, setOnboardingChecked] = useState<boolean>(false);
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [lowNetwork, setLowNetwork] = useState<boolean>(false);
  const [forceUpdateUrl, setForceUpdateUrl] = useState<string | null>(null);

  const CURRENT_VERSION_CODE = 1;

  useEffect(() => {
    (mobileApi as any).getAppVersion()
      .then((data: any) => {
        if (data?.success && Number(data.minVersionCode || 1) > CURRENT_VERSION_CODE) {
          setForceUpdateUrl(
            data.storeUrl || 'https://play.google.com/store/apps/details?id=com.lyticlearnmobile'
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('hasSeenOnboarding')
      .then((val) => {
        if (!val) {
          setShowOnboarding(true);
        }
      })
      .catch(() => {})
      .finally(() => setOnboardingChecked(true));
  }, []);

  useEffect(() => {
    return subscribeNetworkStatus((isLow) => setLowNetwork(isLow));
  }, []);

  const handleFinishOnboarding = async () => {
    try {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    } catch {}
    setShowOnboarding(false);
  };

  if (forceUpdateUrl) {
    return (
      <Modal visible transparent={false} animationType="fade">
        <View style={{ flex: 1, backgroundColor: '#F5F8FF', justifyContent: 'center', alignItems: 'center', padding: 28 }}>
          <Image
            source={require('./assets/App Logo.png')}
            style={{ width: 96, height: 96, marginBottom: 18 }}
            resizeMode="contain"
          />
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#0F172A', marginBottom: 8, textAlign: 'center' }}>
            Update Required
          </Text>
          <Text style={{ fontSize: 14, color: '#475569', textAlign: 'center', lineHeight: 20, marginBottom: 24 }}>
            A newer version of Lytic's AMS is available on Google Play Store. Please update to continue using the app.
          </Text>
          <TouchableOpacity
            onPress={() => Linking.openURL(forceUpdateUrl)}
            style={{ backgroundColor: '#1E3A8A', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 26 }}
            activeOpacity={0.85}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Update Now</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  if (!token || !user) {
    if (!onboardingChecked) {
      return null;
    }
    if (showOnboarding) {
      return <OnboardingScreen onFinish={handleFinishOnboarding} />;
    }
    return <LoginScreen />;
  }

  const renderScreen = () => {
    if (isTrial && !TRIAL_ALLOWED_TABS.has(currentTab)) {
      return (
        <AppInProgressView
          featureName={getScreenTitle()}
          onBack={() => setCurrentTab('dashboard')}
        />
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <DashboardScreen
            onNavigate={(s) => setCurrentTab(s)}
            onOpenDrawer={() => setDrawerVisible(true)}
          />
        );
      case 'students':
        return <StudentsScreen />;
      case 'student_roster':
        return <StudentRosterScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'teachers':
        return <TeachersScreen />;
      case 'attendance':
        return <AttendanceScreen />;
      case 'faculty_attendance':
        return <FacultyAttendanceScreen />;
      case 'timetable':
        return <TimetableScreen />;
      case 'homework':
        return <HomeworkScreen />;
      case 'fees':
        return <FeesScreen />;
      case 'announcements':
        return <AnnouncementsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'marksheet':
        return <MarksheetScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'examinations':
        return <ExaminationsScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'results':
        return <ResultsScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'leaves':
        return <LeaveScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'calendar':
        return <CalendarScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'classes_sections':
        return <ClassSectionScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'parents':
        return <ParentsScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'classroom':
        return <ClassroomScreen onBack={() => setCurrentTab('dashboard')} />;
      case 'events':
        return <EventsScreen onBack={() => setCurrentTab('dashboard')} />;
      default:
        return (
          <DashboardScreen
            onNavigate={(s) => setCurrentTab(s)}
            onOpenDrawer={() => setDrawerVisible(true)}
          />
        );
    }
  };

  const getScreenTitle = () => {
    switch (currentTab) {
      case 'attendance': return 'Student Attendance';
      case 'faculty_attendance': return 'Faculty Attendance';
      case 'fees': return 'Fees & Payments';
      case 'profile': return 'Settings & Profile';
      case 'timetable': return 'Timetable';
      case 'homework': return 'Homework & Tasks';
      case 'students': return 'Students Directory';
      case 'student_roster': return 'Student Roster';
      case 'teachers': return 'Faculty Directory';
      case 'announcements': return 'Announcements';
      case 'marksheet': return 'Student Marksheet';
      case 'examinations': return 'Examinations';
      case 'results': return 'Results';
      case 'leaves': return user?.role === 'HOD' ? 'Leave Requests & Approval' : 'Leave Requests';
      case 'calendar': return 'Academic Calendar';
      case 'classes_sections': return 'Class & Section';
      case 'reports': return 'Reports';
      case 'parents': return 'Parents Directory';
      case 'notifications': return 'Notifications';
      case 'classroom': return 'Digital Classroom';
      case 'events': return 'Campus Events';
      case 'settings': return 'Settings';
      default: return user?.institute?.name || 'Sri Krishna College of Technology';
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: isDark ? '#000000' : '#013566' }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="light-content" />

      {/* Top Navbar Header with Curved Bottom Arc & Circle Moving Gradient Background */}
      {currentTab !== 'dashboard' && (
        <View style={[styles.curvedHeaderWrapper, { backgroundColor: themeColors.bgLight }]}>
          <View style={styles.curvedArcMask}>
            <View style={styles.gradientContainer}>
              <MovingGradientBackground style={styles.topBarGradient}>
                <View style={styles.topBarRow}>
                  {/* Left: 3-dashes hamburger menu button */}
                  <TouchableOpacity
                    style={styles.hamburgerBtn}
                    onPress={() => setDrawerVisible(true)}
                    activeOpacity={0.6}
                    hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                  >
                    <View style={styles.hamburgerDash} />
                    <View style={styles.hamburgerDash} />
                    <View style={styles.hamburgerDash} />
                  </TouchableOpacity>

                  {/* Center: Title of the page & School name below */}
                  <View style={styles.topBarCenter}>
                    <Text style={styles.topBarTitleText} adjustsFontSizeToFit minimumFontScale={0.85}>
                      {getScreenTitle()}
                    </Text>
                    <Text style={styles.topBarSubTitleText}>
                      {user.institute?.name || 'Sri Krishna College of Technology'}
                    </Text>
                  </View>

                  {/* Right: School icon badge */}
                  <View style={styles.headerCorner}>
                    <View style={styles.logoBadge}>
                      <Image
                        source={require('./assets/skct logo.jpeg')}
                        style={styles.logoBadgeImage}
                        resizeMode="contain"
                      />
                    </View>
                  </View>
                </View>
              </MovingGradientBackground>
            </View>
          </View>
        </View>
      )}

      {/* Active Screen Content */}
      <View style={[styles.screenContainer, { backgroundColor: themeColors.bgLight }]}>
        {renderScreen()}
      </View>

      {/* Persistent Floating Bottom Tab Bar */}
      <BottomTabBar
        currentTab={currentTab}
        onTabChange={(tab) => setCurrentTab(tab)}
        role={user.role}
      />

      {/* Global Hamburger Drawer Menu accessible from all pages */}
      {lowNetwork && (
        <View
          style={{
            position: 'absolute',
            top: 44,
            left: 14,
            right: 14,
            zIndex: 999,
            backgroundColor: '#FEF3C7',
            borderWidth: 1,
            borderColor: '#F59E0B',
            borderRadius: 10,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#92400E', fontSize: 12, fontWeight: '600', flex: 1 }}>
            Low network connectivity. Requests will resume automatically when connection improves.
          </Text>
          <TouchableOpacity onPress={() => setLowNetwork(false)} style={{ paddingLeft: 10 }}>
            <Text style={{ color: '#92400E', fontWeight: '800', fontSize: 13 }}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      <HamburgerDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        onNavigate={(screen) => setCurrentTab(screen)}
        onSignOut={logout}
        role={user?.role}
        userName={user?.fullName}
        instituteName={user?.institute?.name}
        isClassTutor={Boolean(user?.teacher?.isClassTutor || (user as any)?.isClassTutor)}
        studentName={user?.fullName}
        studentClass={user?.role === 'STUDENT' ? ([user?.student?.className, user?.student?.sectionName].filter(Boolean).join(' • ') || undefined) : undefined}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <MainNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#091124',
  },
  curvedHeaderWrapper: {
    width: '100%',
    height: HEADER_HEIGHT,
    backgroundColor: colors.bgLight,
    alignItems: 'center',
    overflow: 'hidden',
  },
  curvedArcMask: {
    width: CURVE_WIDTH,
    height: HEADER_HEIGHT,
    borderBottomLeftRadius: CURVE_RADIUS,
    borderBottomRightRadius: CURVE_RADIUS,
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#091124',
  },
  gradientContainer: {
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
  },
  topBarGradient: {
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  topBarRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hamburgerBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  hamburgerDash: {
    width: 18,
    height: 2.2,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
    marginVertical: 1.8,
  },
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  topBarTitleText: {
    fontFamily: 'Roboto',
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  topBarSubTitleText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.75)',
    textAlign: 'center',
    marginTop: 2,
    letterSpacing: 0.1,
  },
  headerCorner: {
    width: 42,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 2,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    ...shadows.subtle,
  },
  logoBadgeImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
});
