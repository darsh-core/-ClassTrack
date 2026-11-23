import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function NotificationsScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([
    {
      id: '1',
      title: 'End Semester Exam Timetable Released',
      body: 'Autonomous End Semester Examinations for III Year IT (Section E) will commence from Nov 10, 2026.',
      time: '2h ago',
      read: false,
    },
    {
      id: '2',
      title: 'Department Faculty Meeting',
      body: 'Review of continuous internal assessment marks and laboratory records in Seminar Hall.',
      time: '1d ago',
      read: true,
    },
    {
      id: '3',
      title: 'Tuition & Van Fees Reconciliation',
      body: '100% of tuition and transport fee invoices for Odd Semester 2026-27 have been verified.',
      time: '3d ago',
      read: true,
    },
    {
      id: '4',
      title: 'Hackathon: KRISHNECS 2026',
      body: 'Registration open for the annual 24-hr National Hackathon by the Department of IT.',
      time: '5d ago',
      read: true,
    },
  ]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      <View style={styles.banner}>
        <View>
          <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>System Notifications</Text>
          <Text style={styles.bannerSub}>
            {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Circulars
          </Text>
        </View>
        <TouchableOpacity style={[styles.markBtn, { backgroundColor: themeColors.primary }]} onPress={markAllAsRead}>
          <Text style={styles.markBtnText}>Read All</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>Recent Alerts</Text>
      <View style={styles.list}>
        {notifications.map((n) => (
          <View
            key={n.id}
            style={[styles.card, !n.read && styles.cardUnread]}
          >
            <View style={styles.topRow}>
              <Text style={[styles.titleText, { color: themeColors.textPrimary }]}>{n.title}</Text>
              <Text style={styles.timeText}>{n.time}</Text>
            </View>
            <Text style={[styles.bodyText, { color: themeColors.textSecondary }]}>{n.body}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  banner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  bannerTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSub: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  markBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markBtnText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  sectionHeader: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  cardUnread: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  titleText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timeText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: '#94A3B8',
  },
  bodyText: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 12.5,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
