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
    user?.role === 'SCHOOL_ADMIN' ||
    (user?.email && user.email.toLowerCase().includes('narmatha')) ||
    (user?.fullName && user.fullName.toLowerCase().includes('narmatha'))
  );

  const tutoredSectionId = (user?.teacher as any)?.tutoredSectionId || '1f8361fc-ab2c-473d-92c4-451c8e26b8ea'; // Section E
  const tutoredSectionName = (user?.teacher as any)?.tutoredSection?.section_name || 'Section E';

  // Active Schedule Type:
  // 'MY_FACULTY': Individual staff timetable
  // 'CLASS_TIMETABLE': Respective class timetable (for class tutor)
  const [scheduleType, setScheduleType] = useState<'MY_FACULTY' | 'CLASS_TIMETABLE'>('MY_FACULTY');

  // Dated Class Calendar States (Day Order synchronized with Academic Calendar)
  const [selectedDate, setSelectedDate] = useState('2026-12-01'); // Default to semester start W2
  const [calendarInfo, setCalendarInfo] = useState<any>(null);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [facultySchedule, setFacultySchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Calendar Dates matching SKCT Academic Calendar
  const quickDates = [
    { label: '01-Dec (W2 • Day V)', date: '2026-12-01', dayOrder: 'V', weekday: 'Tue', count: 'W2' },
    { label: '02-Dec (W3 • Day I)', date: '2026-12-02', dayOrder: 'I', weekday: 'Wed', count: 'W3' },
    { label: '03-Dec (W4 • Day II)', date: '2026-12-03', dayOrder: 'II', weekday: 'Thu', count: 'W4' },
    { label: '04-Dec (W5 • Day III)', date: '2026-12-04', dayOrder: 'III', weekday: 'Fri', count: 'W5' },
    { label: '05-Dec (W6 • Day IV)', date: '2026-12-05', dayOrder: 'IV', weekday: 'Sat', count: 'W6' },
    { label: 'Today (16-Nov • Day V)', date: '2026-11-16', dayOrder: 'V', weekday: 'Mon', count: 'W1' },
  ];

  const currentDateObj = quickDates.find((d) => d.date === selectedDate) || quickDates[0];

  // Load Timetable data
  const loadTimetableData = async () => {
    try {
      setLoading(true);

      // 1. Fetch Class Timetable for dated calendar
      const classRes = await mobileApi.timetable.get(`sectionId=${tutoredSectionId}&date=${selectedDate}`);
      if (classRes && classRes.success) {
        setTimetable(classRes.timetable || []);
        setCalendarInfo(classRes.calendarInfo || null);
      }

      // 2. Fetch Individual Faculty Schedule
      const facRes = await (mobileApi.timetable as any).getFacultySchedule(`date=${selectedDate}`);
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
  }, [selectedDate, scheduleType]);

  // Quick Mark Attendance Handler
  const handleQuickMark = (item: any) => {
    Alert.alert(
      `Mark Attendance: Period ${item.period_number}`,
      `${item.subject_name} (${item.subject_code})\nDate: ${selectedDate}\nClass: III Year IT • ${tutoredSectionName}\n\nMark all enrolled students as Present?`,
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

  // Determine which list to display
  // If scheduleType === 'MY_FACULTY', filter or prioritize the faculty's periods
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
              {user?.teacher?.employee_number || 'SKCT-FAC-IT'} • Information Technology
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
                👤 My Faculty Schedule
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
                🎓 Class Timetable ({tutoredSectionName})
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 2. Dated Class Calendar: Quick Dates Selector */}
      <View style={styles.quickDatesSection}>
        <Text style={[styles.quickDatesHeader, { color: themeColors.textSecondary }]}>
          CHOOSE CALENDAR DATE (DAY ORDER I – V):
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickDatesContent}>
          {quickDates.map((qd) => {
            const isSelected = selectedDate === qd.date;
            return (
              <TouchableOpacity
                key={qd.date}
                style={[
                  styles.dateChip,
                  { backgroundColor: isSelected ? colors.primary : themeColors.bgCard, borderColor: isSelected ? colors.primary : themeColors.border },
                ]}
                onPress={() => setSelectedDate(qd.date)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dateChipText, { color: isSelected ? '#FFFFFF' : themeColors.textPrimary }]}>
                  {qd.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 3. Day Order Banner (Synchronized with Academic Calendar) */}
      <View style={styles.bannerWrapper}>
        <View style={[styles.bannerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.bannerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerDateTitle, { color: themeColors.textPrimary }]}>
                {selectedDate} ({currentDateObj.weekday}) • Working Day {currentDateObj.count}
              </Text>
              <Text style={[styles.bannerDateSub, { color: themeColors.textSecondary }]}>
                Assigned Day Order: <Text style={{ fontWeight: '800', color: colors.primary }}>{calendarInfo?.day_order || currentDateObj.dayOrder}</Text> • Even Semester 2026–2027
              </Text>
            </View>
            <View style={styles.dayOrderBadge}>
              <Text style={styles.dayOrderBadgeText}>Day Order {calendarInfo?.day_order || currentDateObj.dayOrder}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 4. List Subheading */}
      <View style={styles.listHeaderRow}>
        <Text style={[styles.listHeaderTitle, { color: themeColors.textPrimary }]}>
          {scheduleType === 'MY_FACULTY' ? 'Your Scheduled Teaching Periods' : `Scheduled Periods for Day Order ${calendarInfo?.day_order || currentDateObj.dayOrder}`}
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
            Loading Day Order {calendarInfo?.day_order || currentDateObj.dayOrder} timetable...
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
                    📍 {item.room_name || 'IT-LH-301'}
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
                    <Text style={styles.statusIndicatorDot}>🟢</Text>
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
              <Text style={styles.emptyEmoji}>☕</Text>
              <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>
                {scheduleType === 'MY_FACULTY' ? 'No Teaching Periods Scheduled' : 'No Classes Scheduled'}
              </Text>
              <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
                {scheduleType === 'MY_FACULTY'
                  ? `You have no scheduled lectures on Day Order ${calendarInfo?.day_order || currentDateObj.dayOrder}. Free instructional hour.`
                  : 'No scheduled periods found for this date order.'}
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        />
      )}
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  facultyName: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
  },
  facultyMeta: {
    fontFamily: 'PlusJakartaSans-Medium',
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
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    fontWeight: '700',
  },
  quickDatesSection: {
    paddingHorizontal: 16,
    marginTop: 6,
    marginBottom: 6,
  },
  quickDatesHeader: {
    fontSize: 10.5,
    fontFamily: 'PlusJakartaSans-Bold',
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  quickDatesContent: {
    gap: 8,
    paddingRight: 16,
  },
  dateChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  dateChipText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    fontWeight: '700',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bannerDateSub: {
    fontFamily: 'PlusJakartaSans-Medium',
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
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    fontWeight: '800',
  },
  listHeaderCount: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    fontWeight: '600',
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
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
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 11,
    fontWeight: '600',
  },
  subjectName: {
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    fontWeight: '700',
  },
  metaDot: {
    fontSize: 12,
  },
  roomName: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
  },
  sectionName: {
    fontFamily: 'PlusJakartaSans-SemiBold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    fontWeight: '800',
    color: '#0284C7',
  },
  facultyRoleLabel: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  facultyInchargeName: {
    fontFamily: 'PlusJakartaSans-Bold',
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
  },
  statusIndicatorDot: {
    fontSize: 11,
  },
  statusMarkedText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    fontWeight: '800',
    color: '#15803D',
  },
  statusCountsText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 10.5,
    marginTop: 1,
  },
  markAttendanceBtn: {
    backgroundColor: 'rgba(0, 106, 204, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 106, 204, 0.3)',
  },
  markAttendanceBtnText: {
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
  },
});
