import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';

export default function TimetableScreen() {
  const [timetable, setTimetable] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(1); // 1 = Monday

  const days = [
    { id: 1, label: 'Mon', full: 'Monday' },
    { id: 2, label: 'Tue', full: 'Tuesday' },
    { id: 3, label: 'Wed', full: 'Wednesday' },
    { id: 4, label: 'Thu', full: 'Thursday' },
    { id: 5, label: 'Fri', full: 'Friday' },
    { id: 6, label: 'Sat', full: 'Saturday' },
  ];

  const loadTimetable = async (day: number) => {
    try {
      setLoading(true);
      const res = await mobileApi.timetable.get(`dayOfWeek=${day}`);
      if (res.success) {
        setTimetable(res.timetable || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable(selectedDay);
  }, [selectedDay]);

  const activeDayObj = days.find((d) => d.id === selectedDay);

  return (
    <View style={styles.container}>
      {/* Day Selector Pills */}
      <View style={styles.selectorWrapper}>
        <View style={styles.daySelector}>
          {days.map((d) => {
            const isActive = selectedDay === d.id;
            return (
              <TouchableOpacity
                key={d.id}
                style={[styles.dayTab, isActive && styles.activeDayTab]}
                onPress={() => setSelectedDay(d.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dayText, isActive && styles.activeDayText]}>
                  {d.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.dayHeader}>
        <Text style={styles.dayHeaderTitle}>{activeDayObj?.full} Schedule</Text>
        <Text style={styles.dayHeaderSub}>{timetable.length} periods scheduled</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching daily timetable...</Text>
        </View>
      ) : (
        <FlatList
          data={timetable}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.periodBadge}>
                  <Text style={styles.periodBadgeText}>Period {item.period_number}</Text>
                </View>
                <View style={styles.timeBadge}>
                  <Text style={styles.timeBadgeText}>
                    ⏰ {item.start_time?.slice(0, 5)} - {item.end_time?.slice(0, 5)}
                  </Text>
                </View>
              </View>

              <Text style={styles.subject}>{item.subject_name}</Text>

              <View style={styles.cardDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>🏫</Text>
                  <Text style={styles.detailText}>
                    {item.class_name} • {item.section_name}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailIcon}>👨‍🏫</Text>
                  <Text style={styles.detailText}>
                    {item.teacher_name || 'Faculty Staff'}
                  </Text>
                </View>

                {item.room_name ? (
                  <View style={styles.roomPill}>
                    <Text style={styles.roomText}>📍 {item.room_name}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📅</Text>
              <Text style={styles.emptyTitle}>No classes scheduled</Text>
              <Text style={styles.emptySub}>Enjoy your free time or prep ahead</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  selectorWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  daySelector: {
    flexDirection: 'row',
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    ...shadows.card,
  },
  dayTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 12,
  },
  activeDayTab: {
    backgroundColor: colors.primary,
    ...shadows.glowPrimary,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  activeDayText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginTop: 14,
    marginBottom: 4,
  },
  dayHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textWhite,
  },
  dayHeaderSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 13,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  periodBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  periodBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  timeBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timeBadgeText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  subject: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textWhite,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  cardDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    fontSize: 12,
    marginRight: 5,
  },
  detailText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  roomPill: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.25)',
  },
  roomText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accentCyan,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textWhite,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
});
