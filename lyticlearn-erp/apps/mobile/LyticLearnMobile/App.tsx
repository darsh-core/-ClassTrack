import React, { useState } from 'react';
import {
  View,
  Text,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import BottomTabBar from './src/components/BottomTabBar';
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

function MainNavigator() {
  const { user, token } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(true);

  if (!token || !user) {
    if (showOnboarding) {
      return <OnboardingScreen onFinish={() => setShowOnboarding(false)} />;
    }
    return <LoginScreen onBackToOnboarding={() => setShowOnboarding(true)} />;
  }

  const renderScreen = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardScreen onNavigate={(s) => setCurrentTab(s)} />;
      case 'students':
        return <StudentsScreen />;
      case 'teachers':
        return <TeachersScreen />;
      case 'attendance':
        return <AttendanceScreen />;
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
      default:
        return <DashboardScreen onNavigate={(s) => setCurrentTab(s)} />;
    }
  };

  const isSubScreen = !['dashboard', 'students', 'attendance', 'fees', 'timetable', 'homework', 'profile'].includes(currentTab);

  const getScreenTitle = () => {
    switch (currentTab) {
      case 'teachers': return 'Faculty Directory';
      case 'announcements': return 'Campus Notices';
      default: return 'LyticLearn ERP';
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      {/* Top Navbar Header */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          {isSubScreen ? (
            <TouchableOpacity
              onPress={() => setCurrentTab('dashboard')}
              style={styles.backButton}
              activeOpacity={0.7}
            >
              <Text style={styles.backButtonText}>←</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.logoBadge}>
              <Text style={styles.logoBadgeText}>L</Text>
            </View>
          )}

          <View>
            <Text style={styles.brandTitle}>
              {isSubScreen ? getScreenTitle() : 'LyticLearn'}
            </Text>
            <View style={styles.instituteRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.instituteSub} numberOfLines={1}>
                {user.institute?.name || 'ViviDarsh Public School'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.roleTag}>
          <Text style={styles.roleTagText}>{user.role}</Text>
        </View>
      </View>

      {/* Active Screen Content */}
      <View style={styles.screenContainer}>
        {renderScreen()}
      </View>

      {/* Persistent Floating Bottom Tab Bar */}
      <BottomTabBar
        currentTab={currentTab}
        onTabChange={(tab) => setCurrentTab(tab)}
        role={user.role}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MainNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  topBar: {
    height: 62,
    backgroundColor: colors.bgDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.glowPrimary,
  },
  logoBadgeText: {
    color: colors.textWhite,
    fontSize: 20,
    fontWeight: '900',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.bgCardElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonText: {
    color: colors.textWhite,
    fontSize: 18,
    fontWeight: '700',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textWhite,
    letterSpacing: -0.3,
  },
  instituteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    maxWidth: 200,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentEmerald,
    marginRight: 5,
  },
  instituteSub: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  roleTag: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryLight,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
});
