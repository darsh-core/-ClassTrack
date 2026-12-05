import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function NotificationsScreen() {
  const { colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const [nRes, aRes] = await Promise.all([
        mobileApi.announcements.getNotifications().catch(() => ({ notifications: [] })),
        mobileApi.announcements.getAll().catch(() => ({ announcements: [] })),
      ]);

      const dbNotifs = (nRes?.notifications || []).map((n: any) => ({
        id: n.id,
        title: n.title || 'System Notification',
        body: n.message || n.body || '',
        time: n.created_at ? new Date(n.created_at).toLocaleDateString() : '',
        read: Boolean(n.is_read),
        source: 'notification',
      }));

      const dbAnns = (aRes?.announcements || []).map((a: any) => ({
        id: `ann-${a.id}`,
        title: a.title,
        body: a.message,
        time: (a.published_at || a.created_at) ? new Date(a.published_at || a.created_at).toLocaleDateString() : '',
        read: true,
        source: 'announcement',
      }));

      setNotifications([...dbNotifs, ...dbAnns]);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setNotifications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.read && n.source === 'notification');
    await Promise.all(unread.map((n) => mobileApi.announcements.markNotificationRead(n.id).catch(() => null)));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.bgLight, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.bgLight }]}
      contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadNotifications();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.banner}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>System Notifications</Text>
          <Text style={styles.bannerSub}>
            {user?.institute?.name || 'Academic Portal'} • Bulletins & Alerts
          </Text>
        </View>
        <TouchableOpacity style={[styles.markBtn, { backgroundColor: themeColors.primary }]} onPress={markAllAsRead}>
          <Text style={styles.markBtnText}>Read All</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>
        Recent Alerts ({notifications.length})
      </Text>
      {notifications.length === 0 ? (
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, alignItems: 'center', paddingVertical: 28 }]}>
          <Text style={[styles.bodyText, { color: themeColors.textSecondary }]}>
            No notifications or bulletins found in database.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {notifications.map((n) => (
            <View
              key={n.id}
              style={[
                styles.card,
                { backgroundColor: themeColors.bgCard, borderColor: themeColors.border },
                !n.read && styles.cardUnread,
              ]}
            >
              <View style={styles.topRow}>
                <Text style={[styles.titleText, { color: themeColors.textPrimary }]}>{n.title}</Text>
                <Text style={styles.timeText}>{n.time}</Text>
              </View>
              <Text style={[styles.bodyText, { color: themeColors.textSecondary }]}>{n.body}</Text>
            </View>
          ))}
        </View>
      )}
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
    fontFamily: 'Roboto',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSub: {
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  sectionHeader: {
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timeText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    color: '#94A3B8',
  },
  bodyText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
