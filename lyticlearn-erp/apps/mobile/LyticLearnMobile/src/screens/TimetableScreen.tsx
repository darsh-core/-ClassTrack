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
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function TimetableScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();

  // Class Tutor Check
  const isClassTutor = Boolean(
    user?.teacher?.isClassTutor ||
    (user as any)?.isClassTutor ||
    (user as any)?.is_class_tutor ||
    user?.role === 'CLASS_TUTOR' ||
    user?.role === 'HOD' ||
    user?.role === 'SCHOOL_ADMIN'
  );

  const [sections, setSections] = useState<any[]>([]);
  const [defaultSectionId, setDefaultSectionId] = useState<string>('');
  const tutoredSectionId = (user?.teacher as any)?.tutoredSectionId || (user as any)?.student?.sectionId || defaultSectionId;
  const tutoredSectionName = (user?.teacher as any)?.tutoredSection?.section_name || (user as any)?.student?.sectionName || sections.find(s => s.id === tutoredSectionId)?.section_name || 'Section';

  // Active Schedule Type:
  const [scheduleType, setScheduleType] = useState<'MY_FACULTY' | 'CLASS_TIMETABLE'>('MY_FACULTY');

  // Day Order Filter Dropdown Options (Day I through Day V) & calendar-synced dates
  const [dayOrderOptions, setDayOrderOptions] = useState([
    { order: 'I', label: 'Day Order I', date: '', weekday: 'Day I', count: '', fullLabel: 'Day Order I' },
    { order: 'II', label: 'Day Order II', date: '', weekday: 'Day II', count: '', fullLabel: 'Day Order II' },
    { order: 'III', label: 'Day Order III', date: '', weekday: 'Day III', count: '', fullLabel: 'Day Order III' },
    { order: 'IV', label: 'Day Order IV', date: '', weekday: 'Day IV', count: '', fullLabel: 'Day Order IV' },
    { order: 'V', label: 'Day Order V', date: '', weekday: 'Day V', count: '', fullLabel: 'Day Order V' },
  ]);

  const [selectedDayOrder, setSelectedDayOrder] = useState('I');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isDayOrderModalOpen, setIsDayOrderModalOpen] = useState(false);

  const [calendarInfo, setCalendarInfo] = useState<any>(null);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [facultySchedule, setFacultySchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync sections & academic calendar from DB on mount
  useEffect(() => {
    (async () => {
      try {
        const [secRes, calRes] = await Promise.all([
          mobileApi.academics.getSections().catch(() => ({ sections: [] })),
          mobileApi.calendar.get().catch(() => ({ calendar: [] })),
        ]);
        const secs = secRes?.sections || [];
        setSections(secs);
        if (secs.length > 0) {
          setDefaultSectionId(secs[0].id);
        }

        const calDays = calRes?.calendar || [];
        if (calDays.length > 0) {
          const orders = ['I', 'II', 'III', 'IV', 'V'];
          const updatedOpts = orders.map((ord) => {
            const firstMatch = calDays.find((d: any) => d.day_order === ord);
            if (firstMatch) {
              return {
                order: ord,
                label: `Day Order ${ord}`,
                date: firstMatch.calendar_date,
                weekday: (firstMatch.day_name || '').slice(0, 3),
                count: firstMatch.working_day_count || '',
                fullLabel: `Day Order ${ord} (${firstMatch.calendar_date})`,
              };
            }
            return { order: ord, label: `Day Order ${ord}`, date: new Date().toISOString().split('T')[0], weekday: '', count: '', fullLabel: `Day Order ${ord}` };
          });
          setDayOrderOptions(updatedOpts);

          const todayStr = new Date().toISOString().split('T')[0];
          const todayCal = calDays.find((d: any) => d.calendar_date === todayStr);
          if (todayCal?.day_order) {
            setSelectedDayOrder(todayCal.day_order);
            setSelectedDate(todayCal.calendar_date);
          } else {
            const firstWork = calDays.find((d: any) => d.day_order);
            if (firstWork) {
              setSelectedDayOrder(firstWork.day_order);
              setSelectedDate(firstWork.calendar_date);
            }
          }
        }
      } catch (e) {
        console.error('Timetable init error:', e);
      }
    })();
  }, []);

  const currentDayOrderObj = dayOrderOptions.find((d) => d.order === selectedDayOrder) || dayOrderOptions[0];

  // Load Timetable Data for selected Day Order & Date
  const loadTimetableData = async () => {
    try {
      setLoading(true);

      // 1. Fetch Class Timetable for selected day order and section
      const secQuery = tutoredSectionId ? `sectionId=${tutoredSectionId}&` : '';
      const classRes = await mobileApi.timetable.get(
        `${secQuery}date=${selectedDate}&dayOrder=${selectedDayOrder}`
      );
      if (classRes && classRes.success) {
        setTimetable(classRes.timetable || []);
        setCalendarInfo(classRes.calendarInfo || null);
      }

      // 2. Fetch Individual Faculty Schedule for selected date/day order
      const facRes = await (mobileApi.timetable as any).getFacultySchedule(
        `date=${selectedDate}&dayOrder=${selectedDayOrder}`
      );
      if (facRes && facRes.success && facRes.schedules) {
        setFacultySchedule(facRes.schedules);
      }
    } catch (err) {
      console.error('Timetable load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetableData();
  }, [selectedDate, selectedDayOrder, scheduleType, tutoredSectionId]);

  // Quick Mark Attendance Handler
  const handleQuickMark = (item: any) => {
    Alert.alert(
      `Mark Attendance: Period ${item.period_number}`,
      `${item.subject_name} (${item.subject_code})\nDate: ${selectedDate} • Day Order ${selectedDayOrder}\nClass: III Year IT • ${tutoredSectionName}\n\nMark all enrolled students as Present?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark All Present',
          style: 'default',
          onPress: async () => {
            try {
              setLoading(true);
              const res = await (mobileApi.timetable as any).markPeriod({
                sectionId: tutoredSectionId,
                date: selectedDate,
                periodNumber: item.period_number,
                defaultStatus: 'PRESENT',
              });
              if (res.success) {
                Alert.alert('Success', `Attendance marked for Period ${item.period_number}! (${res.session?.presentCount} Present)`);
                loadTimetableData();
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

  // Determine periods list
  const currentFacultyPeriods = facultySchedule.length > 0
    ? facultySchedule
    : timetable.filter((t) => {
        const teacherName = (user?.fullName || '').toLowerCase();
        const tName = (t.teacher_name || '').toLowerCase();
        return teacherName.length > 0 && tName.includes(teacherName.split(' ')[0]);
      });

  const displayList = scheduleType === 'MY_FACULTY' ? currentFacultyPeriods : timetable;

  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      {/* 1. Header with Faculty Profile & Tutor Badge */}
      <View style={[styles.headerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
        <View style={styles.headerTop}>
          <View style={styles.facultyAvatar}>
            <Text style={styles.facultyAvatarText}>
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'F'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.facultyName, { color: themeColors.textPrimary }]} numberOfLines={1}>
              {user?.fullName || 'Faculty Member'}
            </Text>
            <Text style={[styles.facultyMeta, { color: themeColors.textSecondary }]}>
              {[user?.teacher?.employee_number, user?.teacher?.department].filter(Boolean).join(' • ') || user?.institute?.name || 'Schedule'}
            </Text>
          </View>
          {isClassTutor && (
            <View style={styles.tutorBadge}>
              <Text style={styles.tutorBadgeText}>⭐ Class Tutor</Text>
            </View>
          )}
        </View>

        {/* Tutor Section Switcher if Class Tutor == yes */}
        {isClassTutor && (
          <View style={styles.tutorSwitcher}>
            <TouchableOpacity
              style={[
                styles.switcherTab,
                scheduleType === 'MY_FACULTY' && [styles.switcherTabActive, { backgroundColor: colors.primary }],
              ]}
              onPress={() => setScheduleType('MY_FACULTY')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.switcherTabText,
                  { color: scheduleType === 'MY_FACULTY' ? '#FFFFFF' : themeColors.textSecondary },
                ]}
              >
                My Faculty Schedule
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.switcherTab,
                scheduleType === 'CLASS_TIMETABLE' && [styles.switcherTabActive, { backgroundColor: colors.primary }],
              ]}
              onPress={() => setScheduleType('CLASS_TIMETABLE')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.switcherTabText,
                  { color: scheduleType === 'CLASS_TIMETABLE' ? '#FFFFFF' : themeColors.textSecondary },
                ]}
              >
                Class Timetable ({tutoredSectionName})
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 2. Choose Calendar Date / Day Order Filter Dropdown */}
      <View style={styles.dropdownSection}>
        <Text style={[styles.dropdownSectionLabel, { color: themeColors.textSecondary }]}>
          CHOOSE CALENDAR DATE & DAY ORDER:
        </Text>
        <TouchableOpacity
          style={[
            styles.dayOrderDropdownTrigger,
            { backgroundColor: themeColors.bgCard, borderColor: colors.primary },
          ]}
          onPress={() => setIsDayOrderModalOpen(true)}
          activeOpacity={0.8}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.dropdownSubText, { color: themeColors.textSecondary }]}>
              Active Day Order View
            </Text>
            <Text style={[styles.dropdownMainValue, { color: colors.primary }]}>
              Day Order {selectedDayOrder} • {currentDayOrderObj.weekday} ({selectedDate})
            </Text>
          </View>
          <View style={styles.dropdownBadge}>
            <Text style={styles.dropdownBadgeText}>▼ Change</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 3. Day Order Banner (Synchronized with Academic Calendar) */}
      <View style={styles.bannerWrapper}>
        <View style={[styles.bannerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.bannerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerDateTitle, { color: themeColors.textPrimary }]}>
                {selectedDate} ({currentDayOrderObj.weekday}) • Working Day {currentDayOrderObj.count}
              </Text>
              <Text style={[styles.bannerDateSub, { color: themeColors.textSecondary }]}>
                Assigned Day Order: <Text style={{ fontWeight: '800', color: colors.primary }}>Day Order {selectedDayOrder}</Text> • Even Semester 2026–2027
              </Text>
            </View>
            <View style={styles.dayOrderBadge}>
              <Text style={styles.dayOrderBadgeText}>Day Order {selectedDayOrder}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 4. List Subheading */}
      <View style={styles.listHeaderRow}>
        <Text style={[styles.listHeaderTitle, { color: themeColors.textPrimary }]}>
          {scheduleType === 'MY_FACULTY' ? 'Your Scheduled Teaching Periods' : `Scheduled Periods for Day Order ${selectedDayOrder}`}
        </Text>
        <Text style={[styles.listHeaderCount, { color: themeColors.textSecondary }]}>
          {displayList.length} periods
        </Text>
      </View>

      {/* 5. Periods List */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>
            Loading Day Order {selectedDayOrder} timetable...
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayList}
          keyExtractor={(item, index) => item.id || `period-${item.period_number}-${index}`}
          renderItem={({ item }) => {
            const isMarked = item.is_marked || item.marked;
            const present = parseInt(item.present_count || item.present || 57, 10);
            const total = parseInt(item.total_marked || item.total || 63, 10);
            const pct = Math.round((present / total) * 100) || 90;

            return (
              <View
                style={[
                  styles.periodCard,
                  { backgroundColor: themeColors.bgCard, borderColor: themeColors.border },
                  isMarked && styles.periodCardMarked,
                ]}
              >
                {/* Period & Time Row */}
                <View style={styles.periodCardTop}>
                  <View style={[styles.periodNumberBadge, { backgroundColor: 'rgba(0, 106, 204, 0.12)' }]}>
                    <Text style={[styles.periodNumberText, { color: colors.primary }]}>
                      PERIOD {item.period_number}
                    </Text>
                  </View>
                  <View style={styles.timeBadge}>
                    <Text style={[styles.timeBadgeText, { color: themeColors.textSecondary }]}>
                      ⏰ {item.start_time?.slice(0, 5) || '08:15'} – {item.end_time?.slice(0, 5) || '09:15'}
                    </Text>
                  </View>
                </View>

                {/* Course Name & Details */}
                <Text style={[styles.subjectName, { color: themeColors.textPrimary }]}>
                  {item.subject_name || 'Autonomous Course'}
                </Text>

                <View style={styles.metaRow}>
                  <Text style={[styles.subjectCode, { color: colors.primary }]}>
                    {item.subject_code || '23CS504'}
                  </Text>
                  <Text style={[styles.metaDot, { color: themeColors.textSecondary }]}>•</Text>
                  <Text style={[styles.roomName, { color: themeColors.textSecondary }]}>
                    Room: {item.room_name || 'IT-LH-301'}
                  </Text>
                  {item.section_name && (
                    <>
                      <Text style={[styles.metaDot, { color: themeColors.textSecondary }]}>•</Text>
                      <Text style={[styles.sectionName, { color: themeColors.textSecondary }]}>
                        {item.section_name}
                      </Text>
                    </>
                  )}
                </View>

                {/* Faculty In-Charge */}
                <View style={[styles.facultyInfoRow, { borderTopColor: themeColors.borderLight || themeColors.border }]}>
                  <View style={styles.facultyInitialBadge}>
                    <Text style={styles.facultyInitialText}>
                      {(item.teacher_name || 'F').charAt(0)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.facultyRoleLabel, { color: themeColors.textSecondary }]}>Faculty In-charge</Text>
                    <Text style={[styles.facultyInchargeName, { color: themeColors.textPrimary }]}>
                      {item.teacher_name || user?.fullName || 'Faculty Staff'}
                    </Text>
                  </View>
                </View>

                {/* Attendance Status & Action */}
                <View style={[styles.periodCardFooter, { borderTopColor: themeColors.borderLight || themeColors.border }]}>
                  <View style={styles.attendanceStatusRow}>
                    <View style={styles.statusIndicatorDot} />
                    <View>
                      <Text style={styles.statusMarkedText}>
                        Marked ({pct}%)
                      </Text>
                      <Text style={[styles.statusCountsText, { color: themeColors.textSecondary }]}>
                        {present} Pres • {total - present} Abs • 1 Late
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.markAttendanceBtn}
                    onPress={() => handleQuickMark(item)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.markAttendanceBtnText}>
                      Edit Attendance
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.emptyBox, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <Text style={[styles.emptyEmoji, { fontSize: 16, fontWeight: "800", color: themeColors.primary }]}>[Break]</Text>
              <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>
                {scheduleType === 'MY_FACULTY' ? 'No Teaching Periods Scheduled' : 'No Classes Scheduled'}
              </Text>
              <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
                {scheduleType === 'MY_FACULTY'
                  ? `You have no scheduled lectures on Day Order ${selectedDayOrder}. Free instructional hour.`
                  : 'No scheduled periods found for this date order.'}
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* ========================================================================= */}
      {/* DAY ORDER FILTER DROPDOWN MODAL (Day I through Day V)                     */}
      {/* ========================================================================= */}
      <Modal
        visible={isDayOrderModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDayOrderModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsDayOrderModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Select Day Order</Text>
                    <Text style={[styles.modalSub, { color: themeColors.textSecondary }]}>
                      Synchronized with Academic Calendar (Day I – V)
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setIsDayOrderModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.modalOptionsList}>
                  {dayOrderOptions.map((opt) => {
                    const isSelected = selectedDayOrder === opt.order;
                    return (
                      <TouchableOpacity
                        key={opt.order}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: isSelected ? colors.primary : themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setSelectedDayOrder(opt.order);
                          setSelectedDate(opt.date);
                          setIsDayOrderModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modalOptionOrder,
                              { color: isSelected ? colors.primary : themeColors.textPrimary },
                              isSelected && { fontWeight: '800' },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text style={[styles.modalOptionSub, { color: themeColors.textSecondary }]}>
                            {opt.weekday} • Working Day {opt.count} ({opt.date})
                          </Text>
                        </View>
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
  headerCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginBottom: 8,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  facultyAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facultyAvatarText: {
    fontFamily: 'Roboto',
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  facultyName: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
  },
  facultyMeta: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    marginTop: 2,
  },
  tutorBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  tutorBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  tutorSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 4,
    marginTop: 14,
    gap: 4,
  },
  switcherTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switcherTabActive: {
    backgroundColor: colors.primary,
    ...shadows.subtle,
  },
  switcherTabText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '700',
  },
  dropdownSection: {
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 6,
  },
  dropdownSectionLabel: {
    fontSize: 10.5,
    fontFamily: 'Roboto',
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  dayOrderDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    ...shadows.subtle,
  },
  dropdownSubText: {
    fontSize: 10,
    fontFamily: 'Roboto',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dropdownMainValue: {
    fontSize: 14,
    fontFamily: 'Roboto',
    fontWeight: '800',
    marginTop: 2,
  },
  dropdownBadge: {
    backgroundColor: 'rgba(0, 106, 204, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  dropdownBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.primary,
  },
  bannerWrapper: {
    paddingHorizontal: 16,
    marginVertical: 6,
  },
  bannerCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    ...shadows.subtle,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerDateTitle: {
    fontFamily: 'Roboto',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bannerDateSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    marginTop: 2,
  },
  dayOrderBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  dayOrderBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E40AF',
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  listHeaderTitle: {
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '800',
  },
  listHeaderCount: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '600',
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Roboto',
    fontSize: 13,
    marginTop: 10,
  },
  periodCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    ...shadows.card,
  },
  periodCardMarked: {
    borderLeftWidth: 4,
    borderLeftColor: '#16A34A',
  },
  periodCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  periodNumberBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  periodNumberText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  timeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timeBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '600',
  },
  subjectName: {
    fontFamily: 'Roboto',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 10,
  },
  subjectCode: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '700',
  },
  metaDot: {
    fontSize: 12,
  },
  roomName: {
    fontFamily: 'Roboto',
    fontSize: 12,
  },
  sectionName: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '600',
  },
  facultyInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    marginBottom: 10,
  },
  facultyInitialBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  facultyInitialText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '800',
    color: '#0284C7',
  },
  facultyRoleLabel: {
    fontFamily: 'Roboto',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  facultyInchargeName: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    fontWeight: '700',
  },
  periodCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  attendanceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  statusIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },
  statusMarkedText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '800',
    color: '#15803D',
  },
  statusCountsText: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    marginTop: 1,
  },
  markAttendanceBtn: {
    backgroundColor: 'rgba(0, 106, 204, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 106, 204, 0.3)',
    flexShrink: 0,
    minWidth: 105,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markAttendanceBtnText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    color: colors.primary,
    fontWeight: '700',
  },
  emptyBox: {
    margin: 16,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyTitle: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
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
  modalSub: {
    fontFamily: 'Roboto',
    fontSize: 11,
    marginTop: 2,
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
  modalOptionOrder: {
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOptionSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    marginTop: 2,
  },
  modalOptionCheck: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
});
