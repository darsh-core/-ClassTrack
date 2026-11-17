import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';

interface CalendarScreenProps {
  onBack?: () => void;
}

export default function CalendarScreen({ onBack }: CalendarScreenProps) {
  const { user } = useAuth();
  const [calendarDays, setCalendarDays] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'WORKING' | 'HOLIDAY' | 'EXAM'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    try {
      const res = await (mobileApi as any).calendar.get('semester=EVEN');
      if (res && res.success) {
        setCalendarDays(res.calendar || []);
        setSummary(res.summary || null);
      }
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

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const months = [
    { label: 'All', value: 'ALL' },
    { label: 'Dec', value: '2026-12' },
    { label: 'Jan', value: '2027-01' },
    { label: 'Feb', value: '2027-02' },
    { label: 'Mar', value: '2027-03' },
    { label: 'Apr', value: '2027-04' },
  ];

  const filteredDays = calendarDays.filter((day) => {
    if (selectedMonth !== 'ALL' && !day.calendar_date.startsWith(selectedMonth)) {
      return false;
    }
    if (typeFilter === 'WORKING' && !day.is_working_day) return false;
    if (typeFilter === 'HOLIDAY' && !day.is_holiday) return false;
    if (typeFilter === 'EXAM' && !day.is_exam_day) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchDate = day.calendar_date.toLowerCase().includes(q);
      const matchDay = day.day_name.toLowerCase().includes(q);
      const matchWd = (day.working_day_count || '').toLowerCase().includes(q);
      const matchOrder = (day.day_order || '').toLowerCase().includes(q);
      const matchAct = (day.activity || '').toLowerCase().includes(q);
      if (!matchDate && !matchDay && !matchWd && !matchOrder && !matchAct) {
        return false;
      }
    }
    return true;
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Banner */}
      <View style={styles.banner}>
        <View style={styles.bannerHeaderRow}>
          <Text style={styles.bannerTitle}>📅 Academic Calendar</Text>
          <View style={styles.semesterTag}>
            <Text style={styles.semesterTagText}>Even Sem 2026-27</Text>
          </View>
        </View>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Sri Krishna College of Technology'}
        </Text>
        <Text style={styles.bannerRange}>01-Dec-2026 to 30-Apr-2027</Text>
      </View>

      {/* KPI Metrics */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Total Days</Text>
          <Text style={styles.metricVal}>{summary?.total_days || calendarDays.length || 151}</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: '#16A34A' }]}>Working</Text>
          <Text style={[styles.metricVal, { color: '#16A34A' }]}>{summary?.working_days || 84}</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: '#D97706' }]}>Holidays</Text>
          <Text style={[styles.metricVal, { color: '#D97706' }]}>{summary?.holidays || 67}</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={[styles.metricLabel, { color: '#9333EA' }]}>Exams</Text>
          <Text style={[styles.metricVal, { color: '#9333EA' }]}>{summary?.exam_days || 4}</Text>
        </View>
      </View>

      {/* Month Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthScroll}>
        {months.map((m) => (
          <TouchableOpacity
            key={m.value}
            style={[styles.monthChip, selectedMonth === m.value && styles.monthChipActive]}
            onPress={() => setSelectedMonth(m.value)}
            activeOpacity={0.7}
          >
            <Text style={[styles.monthChipText, selectedMonth === m.value && styles.monthChipTextActive]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Filter Tabs & Search Box */}
      <View style={styles.filterSection}>
        <View style={styles.typeTabsRow}>
          {(['ALL', 'WORKING', 'HOLIDAY', 'EXAM'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.typeTab, typeFilter === tab && styles.typeTabActive]}
              onPress={() => setTypeFilter(tab)}
              activeOpacity={0.7}
            >
              <Text style={[styles.typeTabText, typeFilter === tab && styles.typeTabTextActive]}>
                {tab === 'ALL' ? 'All' : tab === 'WORKING' ? 'Working' : tab === 'HOLIDAY' ? 'Holidays' : 'Exams'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.searchInput}
          placeholder="Search date, activity, day order..."
          placeholderTextColor="#94A3B8"
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {/* Day Cards List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Syncing academic calendar...</Text>
        </View>
      ) : filteredDays.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No calendar days match your filter.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filteredDays.map((item) => {
            const isExam = item.is_exam_day;
            const isHoliday = item.is_holiday;
            const isSunday = item.day_name === 'Sun';

            return (
              <View
                key={item.calendar_date}
                style={[
                  styles.card,
                  isExam && styles.cardExam,
                  isHoliday && !isExam && !isSunday && styles.cardHoliday,
                ]}
              >
                {/* Date Left Box */}
                <View style={[styles.dateBox, isSunday && styles.dateBoxSunday]}>
                  <Text style={[styles.dateText, isSunday && styles.dateTextSunday]}>
                    {item.calendar_date.split('-').slice(1).join('/')}
                  </Text>
                  <Text style={[styles.dayText, isSunday && styles.dayTextSunday]}>
                    {item.day_name}
                  </Text>
                </View>

                {/* Info Center */}
                <View style={styles.infoBox}>
                  <View style={styles.tagsRow}>
                    {item.working_day_count && (
                      <View style={styles.workingDayTag}>
                        <Text style={styles.workingDayTagText}>{item.working_day_count}</Text>
                      </View>
                    )}
                    {item.day_order && (
                      <View style={styles.dayOrderTag}>
                        <Text style={styles.dayOrderTagText}>Order {item.day_order}</Text>
                      </View>
                    )}
                    {isExam && (
                      <View style={styles.examBadge}>
                        <Text style={styles.examBadgeText}>EXAM</Text>
                      </View>
                    )}
                    {isHoliday && !isSunday && !isExam && (
                      <View style={styles.holidayBadge}>
                        <Text style={styles.holidayBadgeText}>HOLIDAY</Text>
                      </View>
                    )}
                  </View>

                  <Text
                    style={[
                      styles.eventTitle,
                      isExam && { color: '#7E22CE', fontWeight: '800' },
                      isHoliday && !isSunday && { color: '#B45309', fontWeight: '700' },
                    ]}
                    numberOfLines={2}
                  >
                    {item.activity
                      ? item.activity === 'Holiday' && isSunday
                        ? 'Sunday Holiday'
                        : item.activity
                      : item.is_working_day
                      ? `Regular Instructional Day`
                      : 'Non-Instructional Day'}
                  </Text>
                </View>
              </View>
            );
          })}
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  semesterTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  semesterTagText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    color: '#1E40AF',
    fontWeight: '800',
  },
  bannerSub: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 6,
    fontWeight: '600',
  },
  bannerRange: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricLabel: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
  },
  metricVal: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  monthScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  monthChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  monthChipActive: {
    backgroundColor: '#2563EB',
  },
  monthChipText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    color: '#475569',
    fontWeight: '700',
  },
  monthChipTextActive: {
    color: '#FFFFFF',
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  typeTabActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  typeTabText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '700',
  },
  typeTabTextActive: {
    color: '#1D4ED8',
  },
  searchInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: 12.5,
    fontFamily: 'PlusJakartaSans-Regular',
    color: '#0F172A',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    color: colors.textSecondary,
  },
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  cardExam: {
    backgroundColor: '#FAF5FF',
    borderColor: '#D8B4FE',
  },
  cardHoliday: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  dateBox: {
    width: 64,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dateBoxSunday: {
    backgroundColor: '#FEE2E2',
  },
  dateText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    fontWeight: '800',
    color: '#1E40AF',
  },
  dateTextSunday: {
    color: '#DC2626',
  },
  dayText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  dayTextSunday: {
    color: '#DC2626',
  },
  infoBox: {
    flex: 1,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  workingDayTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  workingDayTagText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    fontWeight: '800',
    color: '#1E40AF',
  },
  dayOrderTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  dayOrderTagText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  examBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  examBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    fontWeight: '800',
    color: '#7E22CE',
  },
  holidayBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  holidayBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  eventTitle: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
});
