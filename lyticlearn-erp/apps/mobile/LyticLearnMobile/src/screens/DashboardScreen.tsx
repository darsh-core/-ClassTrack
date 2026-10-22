import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';

export default function DashboardScreen({ onNavigate }: { onNavigate?: (screen: string) => void }) {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setError('');
      const res = await mobileApi.dashboard.get();
      if (res.success) {
        setData(res);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Syncing institutional metrics...</Text>
      </View>
    );
  }

  const role = user?.role;
  const metrics = data?.metrics;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primaryLight}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Welcome Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.greetingSub}>{getGreeting()},</Text>
            <Text style={styles.greetingName}>{user?.fullName || 'Administrator'}</Text>
          </View>
          <View style={styles.roleChip}>
            <View style={styles.statusDot} />
            <Text style={styles.roleChipText}>{user?.roleName || role}</Text>
          </View>
        </View>

        <View style={styles.heroFooter}>
          <Text style={styles.instituteText}>
            🏛️ {user?.institute?.name || 'ViviDarsh Public School'}
          </Text>
          <Text style={styles.todayDate}>
            📅 {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </Text>
        </View>
      </View>

      {/* Quick Action Shortcuts */}
      <View style={styles.quickActionsSection}>
        <Text style={styles.sectionHeader}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('students')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
              <Text style={styles.tileIcon}>🎓</Text>
            </View>
            <Text style={styles.tileLabel}>Students</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('attendance')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Text style={styles.tileIcon}>📋</Text>
            </View>
            <Text style={styles.tileLabel}>Attendance</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('timetable')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(6, 182, 212, 0.15)' }]}>
              <Text style={styles.tileIcon}>📅</Text>
            </View>
            <Text style={styles.tileLabel}>Schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('fees')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Text style={styles.tileIcon}>💳</Text>
            </View>
            <Text style={styles.tileLabel}>Fees</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('homework')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
              <Text style={styles.tileIcon}>📝</Text>
            </View>
            <Text style={styles.tileLabel}>Homework</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickTile}
            onPress={() => onNavigate && onNavigate('announcements')}
            activeOpacity={0.75}
          >
            <View style={[styles.tileIconContainer, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
              <Text style={styles.tileIcon}>📢</Text>
            </View>
            <Text style={styles.tileLabel}>Notices</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* ADMIN & PRINCIPAL METRICS */}
      {(role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Institutional Overview</Text>
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Enrolled Students</Text>
                <Text style={styles.kpiEmoji}>🎓</Text>
              </View>
              <Text style={styles.kpiValue}>{metrics.totalStudents}</Text>
              <Text style={[styles.kpiSub, { color: colors.primaryLight }]}>Active Enrollment</Text>
            </View>

            <View style={[styles.kpiCard, { borderColor: 'rgba(6, 182, 212, 0.3)' }]}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Teaching Faculty</Text>
                <Text style={styles.kpiEmoji}>👩‍🏫</Text>
              </View>
              <Text style={styles.kpiValue}>{metrics.totalTeachers}</Text>
              <Text style={[styles.kpiSub, { color: colors.accentCyan }]}>Instructors & Staff</Text>
            </View>

            <View style={[styles.kpiCard, { borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Today's Attendance</Text>
                <Text style={styles.kpiEmoji}>📊</Text>
              </View>
              <Text style={[styles.kpiValue, { color: colors.accentEmerald }]}>
                {metrics.todayAttendance?.percentage || 0}%
              </Text>
              <Text style={styles.kpiSub}>
                {metrics.todayAttendance?.presentCount || 0} Present Today
              </Text>
            </View>

            <View style={[styles.kpiCard, { borderColor: 'rgba(245, 158, 11, 0.3)' }]}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>Collected Fees</Text>
                <Text style={styles.kpiEmoji}>💰</Text>
              </View>
              <Text style={[styles.kpiValue, { color: colors.accentAmber }]}>
                ₹{(metrics.fees?.totalCollected || 0).toLocaleString()}
              </Text>
              <Text style={styles.kpiSub}>
                ₹{(metrics.fees?.outstanding || 0).toLocaleString()} Due
              </Text>
            </View>
          </View>

          {data.upcomingExams?.length > 0 && (
            <View style={styles.glassPanel}>
              <Text style={styles.panelTitle}>📝 Upcoming Examinations</Text>
              {data.upcomingExams.map((e: any) => (
                <View key={e.id} style={styles.listItem}>
                  <Text style={styles.itemTitle}>{e.exam_name}</Text>
                  <Text style={styles.itemMuted}>
                    {e.start_date ? new Date(e.start_date).toLocaleDateString() : 'TBA'} •{' '}
                    <Text style={{ color: colors.accentCyan }}>{e.status}</Text>
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* TEACHER METRICS */}
      {role === 'TEACHER' && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Faculty Classroom Tasks</Text>
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Assigned Classes</Text>
              <Text style={styles.kpiValue}>{metrics.assignedClassesCount}</Text>
              <Text style={styles.kpiSub}>Active Sections</Text>
            </View>

            <View style={[styles.kpiCard, { borderColor: 'rgba(6, 182, 212, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Today's Periods</Text>
              <Text style={styles.kpiValue}>{metrics.todayPeriodsCount}</Text>
              <Text style={styles.kpiSub}>Scheduled Slots</Text>
            </View>

            <View style={[styles.kpiCard, { borderColor: 'rgba(245, 158, 11, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Active Homework</Text>
              <Text style={styles.kpiValue}>{metrics.activeHomeworkCount}</Text>
              <Text style={styles.kpiSub}>Pending Submissions</Text>
            </View>
          </View>

          {data.todayTimetable?.length > 0 && (
            <View style={styles.glassPanel}>
              <Text style={styles.panelTitle}>⏰ Today's Class Timetable</Text>
              {data.todayTimetable.map((tt: any) => (
                <View key={tt.id} style={styles.listItem}>
                  <Text style={styles.itemTitle}>
                    Period {tt.period_number}: {tt.subject_name}
                  </Text>
                  <Text style={styles.itemMuted}>
                    {tt.class_name} - {tt.section_name} ({tt.start_time?.slice(0, 5)} - {tt.end_time?.slice(0, 5)})
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* PARENT METRICS */}
      {role === 'PARENT' && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Enrolled Children</Text>
          {data.children?.map((c: any) => (
            <View key={c.id} style={styles.glassPanel}>
              <View style={styles.childHeader}>
                <View style={styles.avatarMini}>
                  <Text style={styles.avatarMiniText}>{c.full_name?.charAt(0) || 'S'}</Text>
                </View>
                <View>
                  <Text style={styles.itemTitle}>{c.full_name}</Text>
                  <Text style={styles.itemMuted}>
                    Admission No: {c.admission_number} • Class: {c.class_name || 'N/A'} - {c.section_name || 'N/A'}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ACCOUNTANT METRICS */}
      {role === 'ACCOUNTANT' && metrics && (
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Accounts Ledger</Text>
          <View style={styles.grid}>
            <View style={[styles.kpiCard, { borderColor: 'rgba(99, 102, 241, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Total Invoiced</Text>
              <Text style={styles.kpiValue}>₹{metrics.totalInvoiced?.toLocaleString()}</Text>
            </View>
            <View style={[styles.kpiCard, { borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Total Collected</Text>
              <Text style={[styles.kpiValue, { color: colors.accentEmerald }]}>
                ₹{metrics.totalCollected?.toLocaleString()}
              </Text>
            </View>
            <View style={[styles.kpiCard, { borderColor: 'rgba(244, 63, 94, 0.3)' }]}>
              <Text style={styles.kpiLabel}>Outstanding Dues</Text>
              <Text style={[styles.kpiValue, { color: colors.accentRose }]}>
                ₹{metrics.outstandingBalance?.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bgDark,
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 14,
  },
  heroBanner: {
    margin: 16,
    padding: 20,
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    ...shadows.card,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingSub: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  greetingName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textWhite,
    letterSpacing: -0.4,
    marginTop: 2,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.35)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentEmerald,
    marginRight: 6,
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  instituteText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  todayDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  quickActionsSection: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textWhite,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickTile: {
    width: '31%',
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileIcon: {
    fontSize: 20,
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    margin: 16,
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    flex: 1,
  },
  retryBtn: {
    backgroundColor: colors.accentRose,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 11,
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    backgroundColor: colors.bgCard,
    width: '48%',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    ...shadows.card,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  kpiEmoji: {
    fontSize: 14,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textWhite,
    marginVertical: 4,
    letterSpacing: -0.4,
  },
  kpiSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  glassPanel: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  panelTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textWhite,
    marginBottom: 12,
  },
  listItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  itemMuted: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  childHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarMini: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarMiniText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 16,
  },
});
