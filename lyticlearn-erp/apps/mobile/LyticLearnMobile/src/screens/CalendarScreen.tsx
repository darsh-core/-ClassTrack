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
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface CalendarScreenProps {
  onBack?: () => void;
}

export default function CalendarScreen({ onBack }: CalendarScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [calendarDays, setCalendarDays] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'WORKING' | 'HOLIDAY' | 'EXAM'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Dropdown Modal States
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);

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

  // Dropdown 1: Month Options derived dynamically from calendarDays
  const monthOptions = React.useMemo(() => {
    const ymList = Array.from(
      new Set(calendarDays.map((d) => String(d.calendar_date || '').slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))
    ).sort();
    return [
      { label: 'All Months', shortLabel: 'All', value: 'ALL' },
      ...ymList.map((ym) => {
        const [y, m] = ym.split('-');
        const dt = new Date(Number(y), Number(m) - 1, 1);
        const shortLabel = dt.toLocaleDateString('en-US', { month: 'short' });
        return { label: `${shortLabel} (${y})`, shortLabel, value: ym };
      }),
    ];
  }, [calendarDays]);

  // Dropdown 2: Type Options
  const typeOptions: { label: string; shortLabel: string; value: 'ALL' | 'WORKING' | 'HOLIDAY' | 'EXAM' }[] = [
    { label: 'All Days', shortLabel: 'All', value: 'ALL' },
    { label: 'Working Days', shortLabel: 'Working', value: 'WORKING' },
    { label: 'Holidays & Sundays', shortLabel: 'Holidays', value: 'HOLIDAY' },
    { label: 'Examination Days', shortLabel: 'Exams', value: 'EXAM' },
  ];

  const currentMonthObj = monthOptions.find((m) => m.value === selectedMonth) || monthOptions[0];
  const currentTypeObj = typeOptions.find((t) => t.value === typeFilter) || typeOptions[0];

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
      const matchDay = (day.day_name || '').toLowerCase().includes(q);
      const matchWd = (day.working_day_count || '').toLowerCase().includes(q);
      const matchOrder = (day.day_order || '').toLowerCase().includes(q);
      const matchAct = (day.activity || '').toLowerCase().includes(q);
      if (!matchDate && !matchDay && !matchWd && !matchOrder && !matchAct) {
        return false;
      }
    }
    return true;
  });

  const isFiltered = selectedMonth !== 'ALL' || typeFilter !== 'ALL' || searchTerm.trim().length > 0;

  const handleResetFilters = () => {
    setSelectedMonth('ALL');
    setTypeFilter('ALL');
    setSearchTerm('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: themeColors.bgLight }}>
      <ScrollView
        style={[styles.container, { backgroundColor: themeColors.bgLight }]}
        contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Banner */}
        <View style={[styles.banner, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.bannerHeaderRow}>
            <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Academic Calendar</Text>
            <View style={styles.semesterTag}>
              <Text style={styles.semesterTagText}>Even Sem 2026-27</Text>
            </View>
          </View>
          <Text style={[styles.bannerSub, { color: themeColors.textPrimary }]}>
            {user?.institute?.name || 'Academic Portal'}
          </Text>
          <Text style={[styles.bannerRange, { color: themeColors.textSecondary }]}>
            {calendarDays.length > 0
              ? `${calendarDays[0].calendar_date} to ${calendarDays[calendarDays.length - 1].calendar_date}`
              : 'Database Academic Calendar'}
          </Text>
        </View>

        {/* KPI Metrics */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>Total Days</Text>
            <Text style={[styles.metricVal, { color: themeColors.textPrimary }]}>{summary?.totalDays ?? summary?.total_days ?? calendarDays.length}</Text>
          </View>

          <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.metricLabel, { color: '#16A34A' }]}>Working</Text>
            <Text style={[styles.metricVal, { color: '#16A34A' }]}>{summary?.workingDays ?? summary?.working_days ?? calendarDays.filter(d => d.is_working_day).length}</Text>
          </View>

          <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.metricLabel, { color: '#D97706' }]}>Holidays</Text>
            <Text style={[styles.metricVal, { color: '#D97706' }]}>{summary?.holidays ?? calendarDays.filter(d => d.is_holiday).length}</Text>
          </View>

          <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.metricLabel, { color: '#9333EA' }]}>Exams</Text>
            <Text style={[styles.metricVal, { color: '#9333EA' }]}>{summary?.examDays ?? summary?.exam_days ?? calendarDays.filter(d => d.is_exam_day).length}</Text>
          </View>
        </View>

        {/* Filter & Search Section */}
        <View style={[styles.filterCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          {/* 1. Search Bar */}
          <View style={[styles.searchBox, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border }]}>
            <Text style={[styles.searchIcon, { color: themeColors.textMuted }]}>Search:</Text>
            <TextInput
              style={[styles.searchInput, { color: themeColors.textPrimary }]}
              placeholder="Search date, activity, day order..."
              placeholderTextColor="#94A3B8"
              value={searchTerm}
              onChangeText={setSearchTerm}
              returnKeyType="search"
            />
            {searchTerm.length > 0 && (
              <TouchableOpacity onPress={() => setSearchTerm('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.clearIcon}>X</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 2. Two Filter Dropdown Menus */}
          <View style={styles.dropdownsRow}>
            {/* Dropdown 1: Month Menu */}
            <TouchableOpacity
              style={[
                styles.dropdownTrigger,
                { backgroundColor: selectedMonth !== 'ALL' ? 'rgba(0, 106, 204, 0.12)' : themeColors.bgInput, borderColor: selectedMonth !== 'ALL' ? colors.primary : themeColors.border },
              ]}
              onPress={() => setIsMonthModalOpen(true)}
              activeOpacity={0.7}
            >
              <View style={styles.dropdownTriggerInner}>
                <Text style={[styles.dropdownLabel, { color: themeColors.textSecondary }]}>Month</Text>
                <Text style={[styles.dropdownValue, { color: selectedMonth !== 'ALL' ? colors.primary : themeColors.textPrimary }]} numberOfLines={1}>
                  {currentMonthObj.shortLabel}
                </Text>
              </View>
              <Text style={[styles.dropdownArrow, { color: selectedMonth !== 'ALL' ? colors.primary : themeColors.textSecondary }]}>▼</Text>
            </TouchableOpacity>

            {/* Dropdown 2: Type Menu */}
            <TouchableOpacity
              style={[
                styles.dropdownTrigger,
                { backgroundColor: typeFilter !== 'ALL' ? 'rgba(0, 106, 204, 0.12)' : themeColors.bgInput, borderColor: typeFilter !== 'ALL' ? colors.primary : themeColors.border },
              ]}
              onPress={() => setIsTypeModalOpen(true)}
              activeOpacity={0.7}
            >
              <View style={styles.dropdownTriggerInner}>
                <Text style={[styles.dropdownLabel, { color: themeColors.textSecondary }]}>Type</Text>
                <Text style={[styles.dropdownValue, { color: typeFilter !== 'ALL' ? colors.primary : themeColors.textPrimary }]} numberOfLines={1}>
                  {currentTypeObj.shortLabel}
                </Text>
              </View>
              <Text style={[styles.dropdownArrow, { color: typeFilter !== 'ALL' ? colors.primary : themeColors.textSecondary }]}>▼</Text>
            </TouchableOpacity>
          </View>

          {/* Filter Status Strip */}
          <View style={styles.filterMetaRow}>
            <Text style={[styles.filterMetaText, { color: themeColors.textSecondary }]}>
              Showing <Text style={{ fontWeight: '800', color: themeColors.textPrimary }}>{filteredDays.length}</Text> of {calendarDays.length} days
            </Text>
            {isFiltered && (
              <TouchableOpacity onPress={handleResetFilters} activeOpacity={0.7}>
                <Text style={styles.resetFilterText}>Reset Filters ↺</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Day Cards List */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>Syncing academic calendar...</Text>
          </View>
        ) : filteredDays.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.emptyEmoji, { color: themeColors.primary, fontSize: 16, fontWeight: "800" }]}>[Calendar]</Text>
            <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>No matching days found</Text>
            <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
              Try adjusting your month or type filter to see more dates.
            </Text>
            <TouchableOpacity style={styles.resetBtn} onPress={handleResetFilters}>
              <Text style={styles.resetBtnText}>Clear All Filters</Text>
            </TouchableOpacity>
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
                    { backgroundColor: themeColors.bgCard, borderColor: themeColors.border },
                    isExam && (isDark ? styles.cardExamDark : styles.cardExam),
                    isHoliday && !isExam && !isSunday && (isDark ? styles.cardHolidayDark : styles.cardHoliday),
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
                        { color: themeColors.textPrimary },
                        isExam && { color: '#A855F7', fontWeight: '800' },
                        isHoliday && !isSunday && { color: '#F59E0B', fontWeight: '700' },
                      ]}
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

      {/* ========================================================================= */}
      {/* DROPDOWN 1 MODAL: MONTH FILTER (All, Jan, Feb, Mar, Apr, Dec)            */}
      {/* ========================================================================= */}
      <Modal
        visible={isMonthModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMonthModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsMonthModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Filter by Month</Text>
                  <TouchableOpacity onPress={() => setIsMonthModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.modalOptionsList}>
                  {monthOptions.map((opt) => {
                    const isSelected = selectedMonth === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setSelectedMonth(opt.value);
                          setIsMonthModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            { color: isSelected ? colors.primary : themeColors.textPrimary },
                            isSelected && { fontWeight: '800' },
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {isSelected && <Text style={styles.modalOptionCheck}>[Selected]</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ========================================================================= */}
      {/* DROPDOWN 2 MODAL: TYPE FILTER (All, Working, Holidays, Exams)             */}
      {/* ========================================================================= */}
      <Modal
        visible={isTypeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsTypeModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsTypeModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Filter by Day Type</Text>
                  <TouchableOpacity onPress={() => setIsTypeModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.modalOptionsList}>
                  {typeOptions.map((opt) => {
                    const isSelected = typeFilter === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setTypeFilter(opt.value);
                          setIsTypeModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            { color: isSelected ? colors.primary : themeColors.textPrimary },
                            isSelected && { fontWeight: '800' },
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {isSelected && <Text style={styles.modalOptionCheck}>[Selected]</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  content: {
    padding: 16,
    paddingBottom: 110,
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
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
    fontSize: 11,
    color: '#1E40AF',
    fontWeight: '800',
  },
  bannerSub: {
    fontFamily: 'Roboto',
    fontSize: 13,
    color: colors.textPrimary,
    marginTop: 6,
    fontWeight: '600',
  },
  bannerRange: {
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
  },
  metricVal: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 13,
    fontFamily: 'Roboto',
  },
  clearIcon: {
    fontSize: 14,
    color: '#94A3B8',
    padding: 4,
  },
  dropdownsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  dropdownTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  dropdownTriggerInner: {
    flex: 1,
  },
  dropdownLabel: {
    fontSize: 10,
    fontFamily: 'Roboto',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dropdownValue: {
    fontSize: 13,
    fontFamily: 'Roboto',
    fontWeight: '700',
    marginTop: 1,
  },
  dropdownArrow: {
    fontSize: 10,
    marginLeft: 6,
  },
  filterMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  filterMetaText: {
    fontSize: 11.5,
    fontFamily: 'Roboto',
  },
  resetFilterText: {
    fontSize: 11.5,
    fontFamily: 'Roboto',
    color: colors.primary,
    fontWeight: '700',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Roboto',
    fontSize: 13,
    marginTop: 8,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    fontFamily: 'Roboto',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptyText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    textAlign: 'center',
    marginBottom: 14,
  },
  resetBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '700',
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
  cardExamDark: {
    backgroundColor: 'rgba(147, 51, 234, 0.15)',
    borderColor: 'rgba(147, 51, 234, 0.4)',
  },
  cardHoliday: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  cardHolidayDark: {
    backgroundColor: 'rgba(217, 119, 6, 0.15)',
    borderColor: 'rgba(217, 119, 6, 0.4)',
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
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '800',
    color: '#1E40AF',
  },
  dateTextSunday: {
    color: '#DC2626',
  },
  dayText: {
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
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
    fontFamily: 'Roboto',
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  eventTitle: {
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  modalTitle: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
  },
  modalClose: {
    fontSize: 18,
    fontWeight: '600',
    padding: 4,
  },
  modalOptionsList: {
    gap: 8,
  },
  modalOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalOptionText: {
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOptionCheck: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
});
