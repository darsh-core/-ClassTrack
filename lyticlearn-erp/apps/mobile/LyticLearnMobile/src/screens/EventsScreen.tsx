import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface EventsScreenProps {
  onBack?: () => void;
}

export default function EventsScreen({ onBack }: EventsScreenProps) {
  const { colors: themeColors } = useTheme();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      const res = await mobileApi.calendar.getEvents();
      setEvents(res?.events || []);
    } catch (err) {
      console.error('Failed to load calendar events:', err);
      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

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
            loadEvents();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View style={[styles.banner, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
        <Image
          source={require('../../assets/events.png')}
          style={styles.bannerIcon}
          resizeMode="contain"
        />
        <View style={styles.bannerText}>
          <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Campus Events & Activities</Text>
          <Text style={[styles.bannerSub, { color: themeColors.textSecondary }]}>Live academic & campus events from database</Text>
        </View>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>
        Scheduled Events ({events.length})
      </Text>
      {events.length === 0 ? (
        <View style={[styles.eventCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, alignItems: 'center', paddingVertical: 28 }]}>
          <Text style={[styles.eventDescription, { color: themeColors.textSecondary, marginBottom: 0 }]}>
            No campus events scheduled in database.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {events.map((ev) => (
            <View key={ev.id} style={[styles.eventCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.eventHeader}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{ev.event_type || 'EVENT'}</Text>
                </View>
                <Text style={[styles.eventDate, { color: themeColors.textPrimary }]}>
                  {ev.start_date}{ev.end_date && ev.end_date !== ev.start_date ? ` – ${ev.end_date}` : ''}
                </Text>
              </View>

              <Text style={[styles.eventTitle, { color: themeColors.textPrimary }]}>{ev.title}</Text>
              {ev.description ? (
                <Text style={[styles.eventDescription, { color: themeColors.textSecondary }]}>{ev.description}</Text>
              ) : null}

              <View style={styles.metaRow}>
                <Text style={styles.metaItem}>{ev.is_holiday ? 'Holiday / Non-Instructional' : 'Campus Activity'}</Text>
              </View>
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
    backgroundColor: colors.bgLight,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  banner: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  bannerIcon: {
    width: 52,
    height: 52,
    marginRight: 14,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  bannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  eventCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  eventDate: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  eventDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaItem: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
