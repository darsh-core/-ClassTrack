import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ImageBackground,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

export interface TabItem {
  key: string;
  label: string;
  icon: ImageSourcePropType;
  filledIcon: ImageSourcePropType;
}

const homeIcon = require('../../assets/home icon.png');
const homeFilled = require('../../assets/home filled icon.png');
const attIcon = require('../../assets/attendance icon.png');
const attFilled = require('../../assets/attendance filled icon.png');
const timetableIcon = require('../../assets/timetable icon.png');
const feesIcon = require('../../assets/fees icon.png');
const feesFilled = require('../../assets/fees filled icon.png');
const profileIcon = require('../../assets/profile icon.png');
const profileFilled = require('../../assets/profile filled icon.png');
const schoolIcon = require('../../assets/school icon.png');
const homeworkIcon = require('../../assets/homework icon.png');

interface BottomTabBarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  role?: string;
}

export default function BottomTabBar({ currentTab, onTabChange, role }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  let tabs: TabItem[] = [];

  if (role === 'HOD') {
    tabs = [
      { key: 'dashboard', label: 'Home', icon: homeIcon, filledIcon: homeFilled },
      { key: 'attendance', label: 'Attendance', icon: attIcon, filledIcon: attFilled },
      { key: 'timetable', label: 'Timetable', icon: timetableIcon, filledIcon: timetableIcon },
      { key: 'student_roster', label: 'Students', icon: schoolIcon, filledIcon: schoolIcon },
      { key: 'profile', label: 'Profile', icon: profileIcon, filledIcon: profileFilled },
    ];
  } else if (role === 'TEACHER') {
    tabs = [
      { key: 'dashboard', label: 'Home', icon: homeIcon, filledIcon: homeFilled },
      { key: 'attendance', label: 'Attendance', icon: attIcon, filledIcon: attFilled },
      { key: 'timetable', label: 'Timetable', icon: timetableIcon, filledIcon: timetableIcon },
      { key: 'reports', label: 'Reports', icon: homeworkIcon, filledIcon: homeworkIcon },
      { key: 'profile', label: 'Profile', icon: profileIcon, filledIcon: profileFilled },
    ];
  } else if (role === 'STUDENT') {
    tabs = [
      { key: 'dashboard', label: 'Home', icon: homeIcon, filledIcon: homeFilled },
      { key: 'attendance', label: 'Attendance', icon: attIcon, filledIcon: attFilled },
      { key: 'timetable', label: 'Timetable', icon: timetableIcon, filledIcon: timetableIcon },
      { key: 'fees', label: 'Fees', icon: feesIcon, filledIcon: feesFilled },
      { key: 'profile', label: 'Profile', icon: profileIcon, filledIcon: profileFilled },
    ];
  } else {
    // Admin / Default
    tabs = [
      { key: 'dashboard', label: 'Home', icon: homeIcon, filledIcon: homeFilled },
      { key: 'attendance', label: 'Attendance', icon: attIcon, filledIcon: attFilled },
      { key: 'timetable', label: 'Timetable', icon: timetableIcon, filledIcon: timetableIcon },
      { key: 'students', label: 'Students', icon: schoolIcon, filledIcon: schoolIcon },
      { key: 'profile', label: 'Profile', icon: profileIcon, filledIcon: profileFilled },
    ];
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bgCard, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.navRow}>
        {tabs.map((tab) => {
          const isActive = currentTab === tab.key;
          const iconSource = isActive ? tab.filledIcon : tab.icon;

          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tabItem}
              onPress={() => onTabChange(tab.key)}
              activeOpacity={0.7}
            >
              <Image
                source={iconSource}
                style={[
                  styles.tabIcon,
                  { tintColor: isActive ? '#1E3A8A' : (isDark ? '#8E8E93' : '#64748B') },
                ]}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.tabLabel,
                  isActive
                    ? [styles.activeTabLabel, { color: '#1E3A8A' }]
                    : [styles.inactiveTabLabel, { color: isDark ? '#8E8E93' : '#64748B' }],
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  navRow: {
    flexDirection: 'row',
    height: 52,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  tabIcon: {
    width: 24,
    height: 24,
  },
  tabLabel: {
    fontFamily: 'Roboto',
    fontSize: 10,
    marginTop: 3,
    letterSpacing: -0.2,
  },
  activeTabLabel: {
    fontFamily: 'Roboto',
    fontWeight: '700',
  },
  inactiveTabLabel: {
    fontFamily: 'Roboto',
    fontWeight: '500',
  },
});
