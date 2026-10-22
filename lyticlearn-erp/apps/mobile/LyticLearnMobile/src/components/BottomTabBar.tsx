import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { colors, shadows } from '../theme/theme';

export interface TabItem {
  key: string;
  label: string;
  icon: string;
}

interface BottomTabBarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  role?: string;
}

export default function BottomTabBar({ currentTab, onTabChange, role }: BottomTabBarProps) {
  const getTabs = (): TabItem[] => {
    switch (role) {
      case 'TEACHER':
        return [
          { key: 'dashboard', label: 'Home', icon: '🏠' },
          { key: 'attendance', label: 'Attendance', icon: '📋' },
          { key: 'timetable', label: 'Schedule', icon: '📅' },
          { key: 'homework', label: 'Homework', icon: '📝' },
          { key: 'profile', label: 'Profile', icon: '👤' },
        ];
      case 'STUDENT':
      case 'PARENT':
        return [
          { key: 'dashboard', label: 'Home', icon: '🏠' },
          { key: 'attendance', label: 'Attendance', icon: '📋' },
          { key: 'timetable', label: 'Schedule', icon: '📅' },
          { key: 'fees', label: 'Fees', icon: '💳' },
          { key: 'profile', label: 'Profile', icon: '👤' },
        ];
      case 'ACCOUNTANT':
        return [
          { key: 'dashboard', label: 'Home', icon: '🏠' },
          { key: 'fees', label: 'Fees', icon: '💳' },
          { key: 'students', label: 'Students', icon: '🎓' },
          { key: 'announcements', label: 'Notices', icon: '📢' },
          { key: 'profile', label: 'Profile', icon: '👤' },
        ];
      case 'SCHOOL_ADMIN':
      case 'PRINCIPAL':
      default:
        return [
          { key: 'dashboard', label: 'Home', icon: '🏠' },
          { key: 'students', label: 'Students', icon: '🎓' },
          { key: 'attendance', label: 'Attendance', icon: '📋' },
          { key: 'fees', label: 'Fees', icon: '💳' },
          { key: 'profile', label: 'Profile', icon: '👤' },
        ];
    }
  };

  const tabs = getTabs();

  return (
    <View style={styles.container}>
      <View style={styles.floatingBar}>
        {tabs.map((tab) => {
          const isActive = currentTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isActive && styles.activeTabItem]}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabIcon, isActive && styles.activeTabIcon]}>
                {tab.icon}
              </Text>
              <Text
                style={[styles.tabLabel, isActive && styles.activeTabLabel]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              {isActive && <View style={styles.activeGlowDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgDark,
    paddingHorizontal: 14,
    paddingBottom: Platform.OS === 'ios' ? 4 : 10,
    paddingTop: 4,
  },
  floatingBar: {
    flexDirection: 'row',
    height: 64,
    backgroundColor: 'rgba(20, 27, 45, 0.96)',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...shadows.card,
  },
  tabItem: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    marginHorizontal: 3,
  },
  activeTabItem: {
    backgroundColor: 'rgba(99, 102, 241, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.4)',
    ...shadows.glowPrimary,
  },
  tabIcon: {
    fontSize: 18,
    opacity: 0.65,
  },
  activeTabIcon: {
    fontSize: 19,
    opacity: 1,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  activeTabLabel: {
    color: colors.textWhite,
    fontWeight: '700',
  },
  activeGlowDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primaryLight,
    marginTop: 2,
  },
});
