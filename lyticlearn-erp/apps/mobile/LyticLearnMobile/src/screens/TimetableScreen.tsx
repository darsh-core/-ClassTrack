import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';

export default function TimetableScreen() {
  const [timetable, setTimetable] = useState<any[]>([]);
  const [calendarInfo, setCalendarInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedSection, setSelectedSection] = useState('731ca881-7aef-42ac-983c-0e34e59b27cd'); // Default Section G
  const [viewMode, setViewMode] = useState<'DATE' | 'DAY_ORDER'>('DATE');
  const [selectedDate, setSelectedDate] = useState('2026-12-01'); // Default to semester start W2
  const [selectedDayOrder, setSelectedDayOrder] = useState('I');

  const sectionsList = [
    { id: '731ca881-7aef-42ac-983c-0e34e59b27cd', label: 'III Year IT • Section G' },
    { id: '1f8361fc-ab2c-473d-92c4-451c8e26b8ea', label: 'III Year IT • Section E' },
    { id: 'f94f44ff-50ce-4dbe-a3f3-bdcf2fc4402d', label: 'II Year IT • Section A' },
  ];

  const quickDates = [
    { label: '01-Dec (W2 • Day V)', date: '2026-12-01' },
    { label: '02-Dec (W3 • Day I)', date: '2026-12-02' },
    { label: '03-Dec (W4 • Day II)', date: '2026-12-03' },
    { label: '04-Dec (W5 • Day III)', date: '2026-12-04' },
    { label: '05-Dec (W6 • Day IV)', date: '2026-12-05' },
    { label: 'Today (16-Nov • Day V)', date: '2026-11-16' },
  ];

  const dayOrderTabs = [
    { order: 'I', label: 'Day I' },
    { order: 'II', label: 'Day II' },
    { order: 'III', label: 'Day III' },
    { order: 'IV', label: 'Day IV' },
    { order: 'V', label: 'Day V' },
  ];

  const loadTimetable = async () => {
    try {
      setLoading(true);
      let query = `sectionId=${selectedSection}`;
      if (viewMode === 'DATE') {
        query += `&date=${selectedDate}`;
      } else {
        query += `&dayOrder=${selectedDayOrder}`;
      }

      const res = await mobileApi.timetable.get(query);
      if (res.success) {
        setTimetable(res.timetable || []);
        setCalendarInfo(res.calendarInfo || null);
      }
    } catch (err) {
      console.error('Timetable load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, [selectedSection, viewMode, selectedDate, selectedDayOrder]);

  const handleQuickMark = (item: any) => {
    Alert.alert(
      `Mark Attendance: Period ${item.period_number}`,
      `${item.subject_name} (${item.subject_code})\nDate: ${selectedDate}\n\nMark all enrolled students as Present?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark All Present',
          style: 'default',
          onPress: async () => {
            try {
              setLoading(true);
              const res = await (mobileApi.timetable as any).markPeriod({
                sectionId: selectedSection,
                date: selectedDate,
                periodNumber: item.period_number,
                defaultStatus: 'PRESENT',
              });
              if (res.success) {
                Alert.alert('Success', `Attendance marked for Period ${item.period_number}! (${res.session?.presentCount} Present)`);
                loadTimetable();
              }
            } catch (e: any) {
              Alert.alert('Error', e.message || 'Failed to mark period attendance');
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* 1. Section Selector Chips */}
      <View style={styles.sectionChipsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sectionChipsContent}>
          {sectionsList.map((sec) => {
            const isSelected = selectedSection === sec.id;
            return (
              <TouchableOpacity
                key={sec.id}
                style={[styles.sectionChip, isSelected && styles.activeSectionChip]}
                onPress={() => setSelectedSection(sec.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.sectionChipText, isSelected && styles.activeSectionChipText]}>
                  {sec.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Mode Selector: Calendar Date vs Day Order Master */}
      <View style={styles.modeTabsWrapper}>
        <View style={styles.modeTabs}>
          <TouchableOpacity
            style={[styles.modeTab, viewMode === 'DATE' && styles.activeModeTab]}
            onPress={() => setViewMode('DATE')}
            activeOpacity={0.8}
          >
            <Text style={[styles.modeTabText, viewMode === 'DATE' && styles.activeModeTabText]}>
              📅 Academic Calendar Date
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeTab, viewMode === 'DAY_ORDER' && styles.activeModeTab]}
            onPress={() => setViewMode('DAY_ORDER')}
            activeOpacity={0.8}
          >
            <Text style={[styles.modeTabText, viewMode === 'DAY_ORDER' && styles.activeModeTabText]}>
              📋 Day Order Grid (I–V)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. Date / Day Order Pills */}
      {viewMode === 'DATE' ? (
        <View style={styles.quickDatesWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickDatesContent}>
            {quickDates.map((qd) => {
              const isSelected = selectedDate === qd.date;
              return (
                <TouchableOpacity
                  key={qd.date}
                  style={[styles.dateChip, isSelected && styles.activeDateChip]}
                  onPress={() => setSelectedDate(qd.date)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dateChipText, isSelected && styles.activeDateChipText]}>
                    {qd.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.dayOrdersWrapper}>
          <View style={styles.dayOrderSelector}>
            {dayOrderTabs.map((d) => {
              const isSelected = selectedDayOrder === d.order;
              return (
                <TouchableOpacity
                  key={d.order}
                  style={[styles.dayOrderTab, isSelected && styles.activeDayOrderTab]}
                  onPress={() => setSelectedDayOrder(d.order)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayOrderText, isSelected && styles.activeDayOrderText]}>
                    {d.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* 4. Day Order Info Banner */}
      {viewMode === 'DATE' && calendarInfo && (
        <View style={styles.bannerWrapper}>
          <View style={[styles.bannerCard, !calendarInfo.is_working_day && styles.holidayBanner]}>
            <View style={styles.bannerHeader}>
              <View style={styles.bannerLeft}>
                <Text style={styles.bannerTitle}>
                  {selectedDate} ({calendarInfo.day_name})
                  {calendarInfo.working_day_count ? ` • Working Day ${calendarInfo.working_day_count}` : ''}
                </Text>
                <Text style={styles.bannerSub}>
                  {calendarInfo.is_working_day
                    ? `Assigned Day Order: ${calendarInfo.day_order} • Even Semester 2026-27`
                    : (calendarInfo.activity || 'Holiday / Non-working day')}
                </Text>
              </View>
              {calendarInfo.is_working_day && (
                <View style={styles.dayOrderBadge}>
                  <Text style={styles.dayOrderBadgeText}>Day Order {calendarInfo.day_order}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {/* 5. Schedule Periods List */}
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderTitle}>
          {viewMode === 'DATE'
            ? (calendarInfo?.day_order ? `Day Order ${calendarInfo.day_order} Periods` : 'Scheduled Periods')
            : `Day Order ${selectedDayOrder} Master Schedule`}
        </Text>
        <Text style={styles.listHeaderSub}>{timetable.length} periods</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading day order timetable & attendance...</Text>
        </View>
      ) : (
        <FlatList
          data={timetable}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isMarked = item.is_marked;
            const present = parseInt(item.present_count || 0, 10);
            const total = parseInt(item.total_marked || 0, 10);
            const pct = total > 0 ? Math.round((present / total) * 100) : 0;

            return (
              <View style={[styles.card, isMarked && styles.cardMarked]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.periodBadge, isMarked && styles.periodBadgeMarked]}>
                    <Text style={[styles.periodBadgeText, isMarked && styles.periodBadgeTextMarked]}>
                      Period {item.period_number}
                    </Text>
                  </View>
                  <View style={styles.timeBadge}>
                    <Text style={styles.timeBadgeText}>
                      ⏰ {item.start_time?.slice(0, 5)} – {item.end_time?.slice(0, 5)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.subject}>{item.subject_name}</Text>
                <Text style={styles.codeText}>{item.subject_code} • {item.room_name || 'Classroom'}</Text>

                <View style={styles.cardDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailIcon}>👨‍🏫</Text>
                    <Text style={styles.detailText}>{item.teacher_name || 'Faculty Staff'}</Text>
                  </View>
                </View>

                {/* Attendance Status Bar & Quick Action */}
                <View style={styles.cardFooter}>
                  {isMarked ? (
                    <View style={styles.markedStatusPill}>
                      <Text style={styles.markedStatusText}>
                        🟢 Marked ({present}/{total} • {pct}%)
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.pendingStatusPill}>
                      <Text style={styles.pendingStatusText}>⚪ Attendance Pending</Text>
                    </View>
                  )}

                  {viewMode === 'DATE' && (
                    <TouchableOpacity
                      style={[styles.markBtn, isMarked && styles.editBtn]}
                      onPress={() => handleQuickMark(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.markBtnText, isMarked && styles.editBtnText]}>
                        {isMarked ? 'Update' : 'Mark Attendance'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📅</Text>
              <Text style={styles.emptyTitle}>No classes scheduled</Text>
              <Text style={styles.emptySub}>
                {calendarInfo?.activity || 'Holiday or non-instructional day'}
              </Text>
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
    backgroundColor: '#F8FAFC',
  },
  sectionChipsWrapper: {
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionChipsContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sectionChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  activeSectionChip: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  sectionChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  activeSectionChipText: {
    color: '#FFFFFF',
  },
  modeTabsWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 9,
  },
  activeModeTab: {
    backgroundColor: '#FFFFFF',
    ...shadows.card,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  activeModeTabText: {
    color: '#2563EB',
    fontWeight: '800',
  },
  quickDatesWrapper: {
    paddingTop: 10,
    paddingBottom: 4,
  },
  quickDatesContent: {
    paddingHorizontal: 16,
    gap: 6,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  activeDateChip: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    borderWidth: 1.5,
  },
  dateChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  activeDateChipText: {
    color: '#1D4ED8',
    fontWeight: '800',
  },
  dayOrdersWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  dayOrderSelector: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  dayOrderTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeDayOrderTab: {
    backgroundColor: '#2563EB',
  },
  dayOrderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  activeDayOrderText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  bannerWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  bannerCard: {
    backgroundColor: '#1E3A8A',
    borderRadius: 14,
    padding: 12,
    ...shadows.card,
  },
  holidayBanner: {
    backgroundColor: '#64748B',
  },
  bannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerLeft: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bannerSub: {
    fontSize: 11,
    color: '#93C5FD',
    marginTop: 2,
  },
  dayOrderBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginLeft: 8,
  },
  dayOrderBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginTop: 12,
    marginBottom: 4,
  },
  listHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  listHeaderSub: {
    fontSize: 12,
    color: '#64748B',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 13,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  cardMarked: {
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  periodBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  periodBadgeMarked: {
    backgroundColor: '#DCFCE7',
  },
  periodBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2563EB',
  },
  periodBadgeTextMarked: {
    color: '#166534',
  },
  timeBadge: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  timeBadgeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  subject: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 10,
  },
  cardDetails: {
    borderTopWidth: 1,
    borderColor: '#F1F5F9',
    paddingTop: 8,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    fontSize: 13,
    marginRight: 6,
  },
  detailText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: '#F1F5F9',
  },
  markedStatusPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  markedStatusText: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '700',
  },
  pendingStatusPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  pendingStatusText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  markBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtn: {
    backgroundColor: '#E2E8F0',
  },
  markBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editBtnText: {
    color: '#334155',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
});
