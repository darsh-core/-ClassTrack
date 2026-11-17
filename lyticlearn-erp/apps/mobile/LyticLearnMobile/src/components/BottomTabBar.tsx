import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface TabItem {
  key: string;
  label: string;
  icon: ImageSourcePropType;
  filledIcon: ImageSourcePropType;
}

const TABS: TabItem[] = [
  {
    key: 'dashboard',
    label: 'Home',
    icon: require('../../assets/home icon.png'),
    filledIcon: require('../../assets/home filled icon.png'),
  },
  {
    key: 'attendance',
    label: 'Attendance',
    icon: require('../../assets/attendance icon.png'),
    filledIcon: require('../../assets/attendance filled icon.png'),
  },
  {
    key: 'fees',
    label: 'Fees',
    icon: require('../../assets/fees icon.png'),
    filledIcon: require('../../assets/fees filled icon.png'),
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: require('../../assets/profile icon.png'),
    filledIcon: require('../../assets/profile filled icon.png'),
  },
];

interface BottomTabBarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  role?: string;
}

export default function BottomTabBar({ currentTab, onTabChange }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.navRow}>
        {TABS.map((tab) => {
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
                  { tintColor: isActive ? '#091124' : '#64748B' },
                ]}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.activeTabLabel : styles.inactiveTabLabel,
                ]}
                numberOfLines={1}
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
    width: 25,
    height: 25,
  },
  tabLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 10.5,
    marginTop: 3,
    letterSpacing: -0.2,
  },
  activeTabLabel: {
    fontFamily: 'PlusJakartaSans-Bold',
    color: '#091124',
    fontWeight: '700',
  },
  inactiveTabLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    color: '#64748B',
    fontWeight: '500',
  },
});
