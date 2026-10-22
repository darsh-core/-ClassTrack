import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';

export default function AttendanceScreen() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [sessRes, sumRes] = await Promise.all([
        mobileApi.attendance.getSessions(),
        mobileApi.attendance.getSummary(),
      ]);
      if (sessRes.success) setSessions(sessRes.sessions || []);
      if (sumRes.success) setSummary(sumRes.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <View style={styles.container}>
      {summary && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>Attendance Performance</Text>
            <View style={styles.sessionBadge}>
              <Text style={styles.sessionBadgeText}>Current Term</Text>
            </View>
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.rateBox}>
              <Text style={styles.ratePercent}>{summary.overallPercentage || 0}%</Text>
              <Text style={styles.rateLabel}>Average Presence</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.countsColumn}>
              <View style={styles.countItem}>
                <View style={[styles.indicatorDot, { backgroundColor: colors.accentEmerald }]} />
                <Text style={styles.countLabel}>Present: </Text>
                <Text style={[styles.countVal, { color: colors.accentEmerald }]}>
                  {summary.present || 0}
                </Text>
              </View>

              <View style={styles.countItem}>
                <View style={[styles.indicatorDot, { backgroundColor: colors.accentRose }]} />
                <Text style={styles.countLabel}>Absent: </Text>
                <Text style={[styles.countVal, { color: colors.accentRose }]}>
                  {summary.absent || 0}
                </Text>
              </View>

              <View style={styles.countItem}>
                <View style={[styles.indicatorDot, { backgroundColor: colors.accentAmber }]} />
                <Text style={styles.countLabel}>Late: </Text>
                <Text style={[styles.countVal, { color: colors.accentAmber }]}>
                  {summary.late || 0}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading attendance logs...</Text>
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
              tintColor={colors.primaryLight}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.sessionCard}>
              <View style={styles.cardTop}>
                <View style={styles.classPill}>
                  <Text style={styles.classPillText}>
                    {item.class_name} - {item.section_name}
                  </Text>
                </View>
                <Text style={styles.dateText}>
                  {new Date(item.attendance_date).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>

              <View style={styles.countersRow}>
                <View style={[styles.pillCounter, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                  <Text style={[styles.counterText, { color: colors.accentEmerald }]}>
                    ✓ {item.present_count} Present
                  </Text>
                </View>
                <View style={[styles.pillCounter, { backgroundColor: 'rgba(244, 63, 94, 0.12)' }]}>
                  <Text style={[styles.counterText, { color: colors.accentRose }]}>
                    ✕ {item.absent_count} Absent
                  </Text>
                </View>
                {item.late_count > 0 && (
                  <View style={[styles.pillCounter, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                    <Text style={[styles.counterText, { color: colors.accentAmber }]}>
                      ⏰ {item.late_count} Late
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.teacherText}>
                  Marked by: {item.marked_by_teacher_name || 'Faculty Staff'}
                </Text>
                <Text style={styles.sessionTypeText}>
                  {item.session_type || 'MORNING'}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyTitle}>No attendance sessions logged</Text>
              <Text style={styles.emptySub}>Classroom roll calls will appear here</Text>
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
  summaryCard: {
    margin: 16,
    marginBottom: 8,
    padding: 18,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    ...shadows.card,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textWhite,
  },
  sessionBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sessionBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rateBox: {
    alignItems: 'center',
    paddingRight: 16,
  },
  ratePercent: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.accentEmerald,
    letterSpacing: -0.5,
  },
  rateLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 48,
    backgroundColor: colors.border,
    marginRight: 18,
  },
  countsColumn: {
    flex: 1,
    gap: 6,
  },
  countItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  countLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  countVal: {
    fontSize: 12,
    fontWeight: '700',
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
  sessionCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  classPill: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
  },
  classPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textWhite,
  },
  dateText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  countersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  pillCounter: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  counterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  teacherText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  sessionTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryLight,
    letterSpacing: 0.5,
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
