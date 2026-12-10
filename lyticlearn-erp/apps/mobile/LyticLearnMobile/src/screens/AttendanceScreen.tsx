import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Linking,
  Alert,
  Clipboard,
  Share,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { shadows } from '../theme/theme';
import { getBaseUrl } from '../config/apiConfig';
import {
  buildAbsentSmsMessage,
  ensureSmsPermission,
  formatPeriodTime,
  sendDirectSms,
} from '../utils/directSms';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Interactive Calendar Picker Modal
function CalendarPickerModal({
  visible,
  onClose,
  selectedDate,
  onSelectDate,
}: {
  visible: boolean;
  onClose: () => void;
  selectedDate: string; // 'YYYY-MM-DD'
  onSelectDate: (dStr: string) => void;
}) {
  const { colors, isDark } = useTheme();

  const [calYear, setCalYear] = useState(() => {
    const parts = selectedDate.split('-');
    return parts.length === 3 ? parseInt(parts[0], 10) : 2026;
  });
  const [calMonth, setCalMonth] = useState(() => {
    const parts = selectedDate.split('-');
    return parts.length === 3 ? parseInt(parts[1], 10) - 1 : 10; // 0-indexed
  });

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay();

  // Selected date parts
  const selectedParts = selectedDate.split('-').map(Number);
  const selY = selectedParts[0];
  const selM = selectedParts[1] - 1;
  const selD = selectedParts[2];

  const calendarCells = useMemo(() => {
    const cells = [];
    // Padding before first day
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ key: `pad-${i}`, day: null, dateStr: null });
    }
    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const fullDateStr = `${calYear}-${mStr}-${dStr}`;
      const isSelected = selY === calYear && selM === calMonth && selD === d;
      cells.push({ key: `day-${d}`, day: d, dateStr: fullDateStr, isSelected });
    }
    return cells;
  }, [calYear, calMonth, daysInMonth, firstDayOfWeek, selY, selM, selD]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.calendarModalCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
        >
          {/* Calendar Header with Month Navigation */}
          <View style={styles.calNavRow}>
            <TouchableOpacity style={styles.calNavArrowBtn} onPress={handlePrevMonth}>
              <Text style={[styles.calNavArrowText, { color: colors.primary }]}>‹</Text>
            </TouchableOpacity>
            <Text style={[styles.calMonthYearTitle, { color: colors.textPrimary }]}>
              {MONTH_NAMES[calMonth]} {calYear}
            </Text>
            <TouchableOpacity style={styles.calNavArrowBtn} onPress={handleNextMonth}>
              <Text style={[styles.calNavArrowText, { color: colors.primary }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Weekday Labels */}
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map((w) => (
              <Text key={w} style={[styles.weekdayText, { color: colors.textSecondary }]}>
                {w}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.daysGrid}>
            {calendarCells.map((cell) => {
              if (!cell.day) {
                return <View key={cell.key} style={styles.dayCellEmpty} />;
              }
              return (
                <TouchableOpacity
                  key={cell.key}
                  style={[
                    styles.dayCell,
                    cell.isSelected && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => {
                    if (cell.dateStr) {
                      onSelectDate(cell.dateStr);
                      onClose();
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayCellText,
                      { color: cell.isSelected ? '#FFFFFF' : colors.textPrimary },
                      cell.isSelected && { fontWeight: '800' },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Quick jump to Today */}
          <TouchableOpacity
            style={[styles.todayJumpBtn, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}
            onPress={() => {
              const today = new Date();
              const y = today.getFullYear();
              const m = String(today.getMonth() + 1).padStart(2, '0');
              const d = String(today.getDate()).padStart(2, '0');
              onSelectDate(`${y}-${m}-${d}`);
              onClose();
            }}
          >
            <Text style={[styles.todayJumpText, { color: colors.primary }]}>Select Today</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export default function AttendanceScreen({ navigation, route }: any) {
  const { user, notifyEnabled, fallbackSmsNumber } = useAuth();
  const { colors, isDark } = useTheme();

  const isHod = user?.role === 'HOD';
  const isStudent = user?.role === 'STUDENT' || user?.role === 'PARENT';

  // Date selection (default to today: 2026-11-20)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);

  // Common Academic Lists
  const [classes, setClasses] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);

  // ==========================================
  // STUDENT SPECIFIC STATE
  // ==========================================
  const [studentData, setStudentData] = useState<any>(null);
  const [studentLoading, setStudentLoading] = useState(false);
  const [studentLogsFilter, setStudentLogsFilter] = useState<'ALL' | 'ABSENT' | 'PRESENT'>('ALL');
  const [studentCalYear, setStudentCalYear] = useState<number>(() => new Date().getFullYear());
  const [studentCalMonth, setStudentCalMonth] = useState<number>(() => new Date().getMonth());

  // ==========================================
  // HOD SPECIFIC STATE
  // ==========================================
  // Class Filter: 'ALL' or sectionId (e.g. Section E, Section G, Section A)
  const [hodClassFilter, setHodClassFilter] = useState<string>('ALL');
  const [showHodClassModal, setShowHodClassModal] = useState(false);

  // Period Filter: 'ALL_DAY' (period 0) or 'PERIOD_WISE'
  const [hodTimeframeFilter, setHodTimeframeFilter] = useState<'ALL_DAY' | 'PERIOD_WISE'>('ALL_DAY');
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const [showHodViewModeModal, setShowHodViewModeModal] = useState(false);

  // Attendance details for HOD
  const [hodSessions, setHodSessions] = useState<any[]>([]);
  const [hodStudentRecords, setHodStudentRecords] = useState<any[]>([]);
  const [hodLoading, setHodLoading] = useState(false);
  const [hodStudentStatusFilter, setHodStudentStatusFilter] = useState<'ALL' | 'ABSENT' | 'PRESENT'>('ALL');

  // ==========================================
  // TEACHER / ADMIN STATE
  // ==========================================
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE'>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [isSmsLogOpen, setIsSmsLogOpen] = useState(false);
  const [smsLogs, setSmsLogs] = useState<any[]>([]);
  const [loadingSmsLogs, setLoadingSmsLogs] = useState(false);
  const [targetPhones, setTargetPhones] = useState<Record<string, string>>({});
  const [absentMessages, setAbsentMessages] = useState<Record<string, string>>({});
  const [smsSentStatus, setSmsSentStatus] = useState<Record<string, any>>({});
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [batchDispatching, setBatchDispatching] = useState(false);
  const [copiedStudentId, setCopiedStudentId] = useState<string | null>(null);
  // ==========================================
  // FACULTY MARKING & TIMETABLE STATE
  // ==========================================
  const [facultySchedule, setFacultySchedule] = useState<any[]>([]);
  const [activeFacultySlot, setActiveFacultySlot] = useState<any | null>(null);
  const [showSlotPickerModal, setShowSlotPickerModal] = useState(false);
  const [facultyFastAbsentInput, setFacultyFastAbsentInput] = useState('');
  const [facultyAttendanceState, setFacultyAttendanceState] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'OD'>>({});
  const [facultySubmitting, setFacultySubmitting] = useState(false);
  const [facultySubmittingWithSms, setFacultySubmittingWithSms] = useState(false);
  const [hodMarkingSection, setHodMarkingSection] = useState<any | null>(null);
  const [showNotifyParentsModal, setShowNotifyParentsModal] = useState(false);
  const [notifyPreviewItems, setNotifyPreviewItems] = useState<any[]>([]);
  const [notifyMeta, setNotifyMeta] = useState<{
    sessionId?: string;
    periodNumber: number;
    subjectName: string;
    timeDisplay: string;
    dateDisplay: string;
    liveNotifyEnabled: boolean;
    fallbackNumber: string;
  } | null>(null);
  const [sendingDirectSms, setSendingDirectSms] = useState(false);
  const [selectedSmsStudentIds, setSelectedSmsStudentIds] = useState<Record<string, boolean>>({});
  const [smsLangMode, setSmsLangMode] = useState<'BOTH' | 'EN' | 'TA'>('BOTH');
  const [editingSmsTemplate, setEditingSmsTemplate] = useState(false);
  const [customSmsTemplate, setCustomSmsTemplate] = useState(
    'Dear Parent, {studentName} was ABSENT on {date} for Period {period} ({subject}, {time}). - SKCT\nஅன்புள்ள பெற்றோரே, {studentName} {date} அன்று பாடவேளை {period} ({subject}, {time}) வகுப்பிற்கு வரவில்லை. - SKCT'
  );

  const buildSmsMessage = (
    studentName: string,
    mode: 'BOTH' | 'EN' | 'TA',
    templateOverride?: string
  ) => {
    const d = notifyMeta?.dateDisplay || selectedDate;
    const p = notifyMeta?.periodNumber || '1';
    const sub = notifyMeta?.subjectName || activeFacultySlot?.subject_name || 'Class';
    const tm = notifyMeta?.timeDisplay || '';

    if (templateOverride !== undefined) {
      return templateOverride
        .replace(/\{studentName\}/g, studentName)
        .replace(/\{date\}/g, d)
        .replace(/\{period\}/g, String(p))
        .replace(/\{subject\}/g, sub)
        .replace(/\{time\}/g, tm);
    }
    const en = `Dear Parent, ${studentName} was ABSENT on ${d} for Period ${p} (${sub}${tm ? `, ${tm}` : ''}). - SKCT`;
    const ta = `அன்புள்ள பெற்றோரே, ${studentName} ${d} அன்று பாடவேளை ${p} (${sub}${tm ? `, ${tm}` : ''}) வகுப்பிற்கு வரவில்லை. - SKCT`;
    if (mode === 'EN') return en;
    if (mode === 'TA') return ta;
    return `${en}\n${ta}`;
  };

  const applySmsLanguageOrTemplate = (mode: 'BOTH' | 'EN' | 'TA', tpl?: string) => {
    setSmsLangMode(mode);
    setNotifyPreviewItems((prev) =>
      prev.map((item) => ({
        ...item,
        messageText: buildSmsMessage(item.studentName, mode, tpl),
      }))
    );
  };

  // Student Profile Modal State
  const [selectedProfileStudent, setSelectedProfileStudent] = useState<any | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  // Attendance CSV Export Modal State
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportReportType, setExportReportType] = useState<'FULL' | 'ABSENTEES' | 'SHORTAGE'>('FULL');
  const [exportStartDate, setExportStartDate] = useState('2026-06-01');
  const [exportEndDate, setExportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [exportSectionFilter, setExportSectionFilter] = useState('ALL');

  const getMobileExportUrl = () => {
    return `${getBaseUrl()}/attendance/reports/export-csv?type=${exportReportType}&startDate=${exportStartDate}&endDate=${exportEndDate}&sectionId=${exportSectionFilter}`;
  };

  const handleDownloadCsv = async () => {
    const url = getMobileExportUrl();
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Clipboard.setString(url);
        Alert.alert('Link Copied', `Direct CSV download URL copied to clipboard:\n\n${url}`);
      }
    } catch (err) {
      Clipboard.setString(url);
      Alert.alert('Download URL Copied', `Direct CSV download URL copied to clipboard:\n\n${url}`);
    }
  };


  
  // Open student profile modal with full DB details
  const openStudentProfile = async (st: any) => {
    const studentId = st.id || st.student_id;
    setSelectedProfileStudent(st);
    setShowProfileModal(true);
    setProfileLoading(true);
    try {
      const res = await mobileApi.students.getById(studentId);
      if (res?.student) {
        setSelectedProfileStudent(res.student);
      }
    } catch (err) {
      console.log('Error fetching student profile:', err);
    } finally {
      setProfileLoading(false);
    }
  };

  // Load faculty timetable schedule
  const loadFacultySchedule = async () => {
    try {
      const res = await mobileApi.timetable.get(`date=${selectedDate}`);
      const tt = res.timetable || [];
      let matches = tt;
      if (user?.role === 'TEACHER') {
        const myTeacherId = user?.teacher?.id;
        matches = tt.filter((entry: any) =>
          (myTeacherId && entry.teacher_id === myTeacherId) ||
          (entry.teacher_email && user.email && entry.teacher_email.toLowerCase() === user.email.toLowerCase()) ||
          (entry.teacher_name && user.fullName && entry.teacher_name.toLowerCase().includes(user.fullName.toLowerCase()))
        );
      }
      setFacultySchedule(matches);
      if (matches.length > 0) {
        const stillValid = activeFacultySlot && matches.some((m: any) => m.id === activeFacultySlot.id);
        if (!stillValid) {
          setActiveFacultySlot(matches[0]);
        }
      } else {
        setActiveFacultySlot(null);
      }
    } catch (err) {
      console.log('Error loading faculty schedule:', err);
    }
  };

  useEffect(() => {
    if (!isStudent) {
      loadFacultySchedule();
    }
  }, [isStudent, selectedDate]);

  // Load students for active faculty slot or HOD marked section
  useEffect(() => {
    const targetSecId = hodMarkingSection?.sectionId || hodMarkingSection?.id || activeFacultySlot?.section_id || selectedSection;
    if (hodMarkingSection?.sectionId && facultySchedule.length > 0) {
      const secMatch = facultySchedule.find(
        (s: any) => s.section_id === hodMarkingSection.sectionId && (!activeFacultySlot || activeFacultySlot.section_id !== hodMarkingSection.sectionId)
      );
      if (secMatch) {
        setActiveFacultySlot(secMatch);
      }
    }
    if (targetSecId) {
      loadSlotStudents(targetSecId);
    }
  }, [hodMarkingSection, activeFacultySlot, selectedSection, selectedDate]);

  const loadSlotStudents = async (secId: string) => {
    setLoading(true);
    try {
      const res = await mobileApi.students.getAll({ sectionId: secId, limit: 100 });
      const stList = res.students || [];
      setStudents(stList);

      const initialMap: Record<string, 'PRESENT' | 'ABSENT' | 'OD'> = {};
      stList.forEach((st: any) => {
        initialMap[st.id] = 'PRESENT';
      });

      const periodNum = activeFacultySlot?.period_number || selectedPeriod || 1;
      try {
        const sessRes = await mobileApi.attendance.getSessions({
          sectionId: secId,
          date: selectedDate,
          periodNumber: periodNum,
        });
        const sList = sessRes.sessions || [];
        if (sList.length > 0) {
          const details = await mobileApi.attendance.getSessionDetails(sList[0].id);
          const recs = details.records || details.session?.records || [];
          recs.forEach((rec: any) => {
            const stId = rec.student_id || rec.studentId;
            const status = rec.status === 'LATE' || rec.status === 'ON_LEAVE' ? 'OD' : rec.status;
            if (stId) initialMap[stId] = status;
          });
        }
      } catch (err) {
        // sessions lookup optional
      }
      setFacultyAttendanceState(initialMap);
    } catch (err) {
      console.log('Error loading slot students:', err);
    } finally {
      setLoading(false);
    }
  };

  const [showMarkDropdown, setShowMarkDropdown] = useState(false);

  // Fast Marking (Present / Absent / OD)
  const handleFastAbsentMark = (targetStatus: 'PRESENT' | 'ABSENT' | 'OD' = 'ABSENT') => {
    setShowMarkDropdown(false);
    if (!facultyFastAbsentInput.trim()) return;
    const tokens = facultyFastAbsentInput
      .split(/[, \s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const newState = { ...facultyAttendanceState };
    let matchCount = 0;

    tokens.forEach((tok) => {
      const cleanTok = tok.replace(/^0+/, '') || '0';
      students.forEach((st) => {
        const adm = String(st.admission_number || '');
        const roll = String(st.roll_number || '');
        const rollNum = roll.replace(/^0+/, '') || '0';
        if (adm.endsWith(tok) || roll === tok || rollNum === cleanTok || adm.endsWith(cleanTok)) {
          newState[st.id] = targetStatus;
          matchCount++;
        }
      });
    });

    setFacultyAttendanceState(newState);
    setFacultyFastAbsentInput('');
    if (matchCount === 0) {
      Alert.alert('No Match', `No students found matching "${facultyFastAbsentInput.trim()}"`);
    }
  };

  const handleSetStudentStatus = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'OD') => {
    setFacultyAttendanceState((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const facultyStats = useMemo(() => {
    const total = students.length;
    let absent = 0;
    let onDuty = 0;
    students.forEach((st) => {
      const s = facultyAttendanceState[st.id] || 'PRESENT';
      if (s === 'ABSENT') absent++;
      else if (s === 'OD') onDuty++;
    });
    return { total, absent, onDuty, present: total - absent - onDuty };
  }, [students, facultyAttendanceState]);

  const saveAttendanceToDb = async () => {
    const secId = hodMarkingSection?.sectionId || hodMarkingSection?.id || activeFacultySlot?.section_id || selectedSection;
    if (!secId) {
      throw new Error('Section is not selected.');
    }
    const matchedSlot =
      (activeFacultySlot && activeFacultySlot.section_id === secId ? activeFacultySlot : null) ||
      facultySchedule.find((s: any) => s.section_id === secId && s.period_number === selectedPeriod) ||
      facultySchedule.find((s: any) => s.section_id === secId) ||
      activeFacultySlot;
    const periodNum = matchedSlot?.period_number || selectedPeriod || 1;
    const subjectName = matchedSlot?.subject_name || 'Scheduled Class';
    const timeDisplay = formatPeriodTime(periodNum, matchedSlot?.start_time, matchedSlot?.end_time);

    const records = students.map((st) => ({
      studentId: st.id,
      status: facultyAttendanceState[st.id] || 'PRESENT',
    }));

    const markRes = await mobileApi.attendance.mark({
      sectionId: secId,
      date: selectedDate,
      periodNumber: periodNum,
      records,
    });

    const sessionId = markRes.session?.id || markRes.sessionId;
    return { sessionId, periodNum, subjectName, timeDisplay };
  };

  const handleShareWhatsAppReport = async () => {
    if (students.length === 0) {
      Alert.alert('No Students', 'No students loaded to share.');
      return;
    }
    const clsName = classes.find((c) => c.id === selectedClass)?.class_name || 'III IT';
    const secName = sections.find((s) => s.id === selectedSection)?.section_name || '';
    const dateDisplay = formatDateDisplay(selectedDate);
    const periodNum = Number(selectedPeriod || 1);
    const timeDisplay = formatPeriodTime(periodNum);
    const absentStudents = students.filter((st) => facultyAttendanceState[st.id] === 'ABSENT');

    const header = [
      `*Attendance Report*`,
      `Class: ${clsName}${secName ? ` - ${secName}` : ''}`,
      `Date: ${dateDisplay}`,
      `Period: P${periodNum} (${timeDisplay})`,
      `Total: ${students.length} | Present: ${students.length - absentStudents.length} | Absent: ${absentStudents.length}`,
      ``,
    ];

    const body =
      absentStudents.length === 0
        ? [`All students are PRESENT.`]
        : [
            `*Absentees List:*`,
            ...absentStudents.map((st, idx) => {
              const fullName = `${st.first_name || ''} ${st.last_name || ''}`.trim() || st.full_name || 'Student';
              const roll = st.admission_number || st.roll_number || '-';
              return `${idx + 1}. ${fullName} (${roll})`;
            }),
          ];

    try {
      await Share.share({ message: [...header, ...body].join('\n') });
    } catch (err: any) {
      Alert.alert('Share Failed', err?.message || 'Unable to open share sheet.');
    }
  };

  const openNotifyParentsPopup = async (preSavedSession?: {
    sessionId?: string;
    periodNum: number;
    subjectName: string;
    timeDisplay: string;
  }) => {
    if (students.length === 0) {
      Alert.alert('No Students', 'No students to notify.');
      return;
    }

    try {
      setFacultySubmittingWithSms(true);
      const saved = preSavedSession || (await saveAttendanceToDb());

      const absentStudents = students.filter((st) => facultyAttendanceState[st.id] === 'ABSENT');
      if (absentStudents.length === 0) {
        Alert.alert('Attendance Saved', `All ${students.length} students are marked PRESENT. No absent alerts to send.`);
        return;
      }

      let liveNotifyEnabled = notifyEnabled;
      let liveFallback = fallbackSmsNumber || '9442211279';
      try {
        const cfg = await mobileApi.appConfig.get();
        if (cfg && cfg.success) {
          liveNotifyEnabled = Boolean(cfg.notifyEnabled);
          liveFallback = cfg.fallbackSmsNumber || '9442211279';
        }
      } catch {
        // Use cached AuthContext config if offline
      }

      const dateDisplay = formatDateDisplay(selectedDate);
      const items = absentStudents.map((st) => {
        const parentPhone = st.parent_phone || st.father_phone || st.mother_phone || st.emergency_contact || liveFallback;
        const targetPhone = liveNotifyEnabled ? parentPhone : liveFallback;
        const recipientName = st.parent_name || st.father_name || st.mother_name || 'Parent / Guardian';
        const messageText = buildAbsentSmsMessage({
          studentName: st.full_name,
          admissionNumber: st.admission_number,
          dateDisplay,
          periodNumber: saved.periodNum,
          subjectName: saved.subjectName,
          timeDisplay: saved.timeDisplay,
        });
        return {
          studentId: st.id,
          studentName: st.full_name,
          admissionNumber: st.admission_number,
          parentPhone,
          targetPhone,
          recipientName,
          messageText,
        };
      });

      setNotifyPreviewItems(items);
      setNotifyMeta({
        sessionId: saved.sessionId,
        periodNumber: saved.periodNum,
        subjectName: saved.subjectName,
        timeDisplay: saved.timeDisplay,
        dateDisplay,
        liveNotifyEnabled,
        fallbackNumber: liveFallback,
      });
      setShowNotifyParentsModal(true);
    } catch (err: any) {
      console.error('Error preparing Notify Parents:', err);
      Alert.alert('Error', err.message || 'Failed to save attendance before notifying parents.');
    } finally {
      setFacultySubmittingWithSms(false);
    }
  };

  const handleConfirmSendDirectSms = async () => {
    const itemsToSend = notifyPreviewItems.filter(
      (item) => selectedSmsStudentIds[item.studentId] !== false
    );
    if (!itemsToSend.length || !notifyMeta) {
      Alert.alert('No Students Selected', 'Please select at least one student to send SMS.');
      return;
    }
    try {
      setSendingDirectSms(true);
      const granted = await ensureSmsPermission();
      if (!granted) {
        Alert.alert(
          'Permission Needed',
          'SMS permission is required to send SMS directly from the app without opening the messaging app.'
        );
        return;
      }

      let sentCount = 0;
      const failedList: string[] = [];
      const dispatchedMessages: any[] = [];

      for (const item of itemsToSend) {
        try {
          await sendDirectSms(item.targetPhone, item.messageText);
          sentCount += 1;
          dispatchedMessages.push({
            studentId: item.studentId,
            recipientPhone: item.targetPhone,
            recipientName: item.recipientName,
            messageText: item.messageText,
            channel: notifyMeta.liveNotifyEnabled ? 'DIRECT_DEVICE_SMS_PARENT' : 'DIRECT_DEVICE_SMS_FALLBACK',
          });
        } catch (smsErr: any) {
          failedList.push(`${item.studentName} (${item.targetPhone}): ${smsErr?.message || 'Send failed'}`);
        }
      }

      if (dispatchedMessages.length > 0) {
        try {
          await mobileApi.attendance.dispatchBatchSms({
            messages: dispatchedMessages,
            sessionId: notifyMeta.sessionId,
            periodNumber: notifyMeta.periodNumber,
          });
        } catch (logErr) {
          console.log('SMS audit log save warning:', logErr);
        }
      }

      setShowNotifyParentsModal(false);

      if (failedList.length === 0) {
        const destSummary = notifyMeta.liveNotifyEnabled
          ? `${sentCount} parent number(s)`
          : `${notifyMeta.fallbackNumber} (${sentCount} alert${sentCount === 1 ? '' : 's'})`;
        Alert.alert('SMS Sent Successfully', `Attendance saved & ${sentCount} SMS sent directly from the app to ${destSummary}.`);
      } else {
        Alert.alert(
          'Partial SMS Result',
          `Sent ${sentCount} of ${notifyPreviewItems.length} SMS.\n\nFailed:\n${failedList.join('\n')}`
        );
      }
    } catch (err: any) {
      Alert.alert('SMS Failed', err?.message || 'Unable to send direct SMS.');
    } finally {
      setSendingDirectSms(false);
    }
  };

  const handleFacultySubmit = async (withSms: boolean) => {
    if (students.length === 0) {
      Alert.alert('No Students', 'No students to submit attendance for.');
      return;
    }
    if (withSms) {
      await openNotifyParentsPopup();
      return;
    }

    try {
      setFacultySubmitting(true);
      const saved = await saveAttendanceToDb();
      const absentCount = students.filter((st) => facultyAttendanceState[st.id] === 'ABSENT').length;

      if (absentCount > 0) {
        Alert.alert(
          'Attendance Saved',
          `Attendance saved in database for ${students.length} students (${absentCount} absent). Would you like to notify parents via SMS now?`,
          [
            { text: 'Done', style: 'cancel' },
            { text: 'Notify Parents', onPress: () => openNotifyParentsPopup(saved) },
          ]
        );
      } else {
        Alert.alert('Attendance Saved', `Attendance saved in database for ${students.length} students.`);
      }
    } catch (err: any) {
      console.error('Error submitting attendance:', err);
      Alert.alert('Error', err.message || 'Failed to submit attendance.');
    } finally {
      setFacultySubmitting(false);
    }
  };

  // Load Classes and Sections
  const loadClassesAndSections = async () => {
    try {
      const [clsRes, secRes] = await Promise.all([
        mobileApi.academics.getClasses(),
        mobileApi.academics.getSections(),
      ]);
      const clsList = clsRes.classes || [];
      const secList = secRes.sections || [];
      setClasses(clsList);
      setSections(secList);

      if (clsList.length > 0) {
        setSelectedClass(clsList[0].id);
        const firstSec = secList.find((s: any) => s.class_id === clsList[0].id) || secList[0];
        if (firstSec) setSelectedSection(firstSec.id);
      }
    } catch (err) {
      console.log('Error loading classes/sections:', err);
    }
  };

  useEffect(() => {
    loadClassesAndSections();
  }, []);

  // Format date helper: YYYY-MM-DD -> DD/MM/YYYY
  const formatDateDisplay = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // ==========================================
  // 1. HOD DATA LOADER: Live Attendance Details
  // ==========================================
  const loadHodAttendanceData = async () => {
    try {
      setHodLoading(true);

      // Query all sessions for the chosen date
      const sessRes = await mobileApi.attendance.getSessions({ date: selectedDate });
      const rawSessions = sessRes.sessions || [];
      setHodSessions(rawSessions);

      // Filter sessions matching classFilter and periodFilter
      let targetSessions = rawSessions;
      if (hodClassFilter !== 'ALL') {
        targetSessions = targetSessions.filter((s: any) => s.section_id === hodClassFilter);
      }

      if (hodTimeframeFilter === 'ALL_DAY') {
        targetSessions = targetSessions.filter((s: any) => s.period_number === 0);
      } else {
        targetSessions = targetSessions.filter((s: any) => s.period_number === selectedPeriod);
      }

      // If no period-specific session found for period 0, take any session for that section
      if (targetSessions.length === 0 && rawSessions.length > 0 && hodTimeframeFilter === 'ALL_DAY') {
        targetSessions = rawSessions.filter((s: any) =>
          hodClassFilter === 'ALL' ? true : s.section_id === hodClassFilter
        );
      }

      // Fetch student records from matching sessions
      const recordsAgg: any[] = [];
      const seenStudentIds = new Set<string>();

      for (const sess of targetSessions) {
        try {
          const detailRes = await mobileApi.attendance.getSessionDetails(sess.id);
          const recs = detailRes.records || [];
          recs.forEach((r: any) => {
            if (!seenStudentIds.has(r.student_id)) {
              seenStudentIds.add(r.student_id);
              recordsAgg.push({
                ...r,
                section_id: sess.section_id,
                class_name: sess.class_name,
                section_name: sess.section_name,
                session_period: sess.period_number,
              });
            }
          });
        } catch (e) {
          console.log('Error loading session detail:', e);
        }
      }

      // If no sessions found in DB for today, fetch enrolled students so HOD sees full section list
      if (recordsAgg.length === 0) {
        let studentsRes;
        if (hodClassFilter !== 'ALL') {
          studentsRes = await mobileApi.students.getAll({ sectionId: hodClassFilter, limit: 100 });
        } else {
          studentsRes = await mobileApi.students.getAll({ limit: 150 });
        }
        const enrolled = studentsRes.students || [];
        enrolled.forEach((st: any) => {
          recordsAgg.push({
            id: `enrolled-${st.id}`,
            student_id: st.id,
            student_name: st.full_name,
            admission_number: st.admission_number,
            roll_number: st.roll_number,
            class_name: st.class_name,
            section_name: st.section_name,
            status: 'PRESENT', // default
          });
        });
      }

      setHodStudentRecords(recordsAgg);
    } catch (err) {
      console.log('Error loading HOD attendance:', err);
    } finally {
      setHodLoading(false);
    }
  };

  useEffect(() => {
    if (isHod) {
      loadHodAttendanceData();
    }
  }, [isHod, selectedDate, hodClassFilter, hodTimeframeFilter, selectedPeriod]);

  // ==========================================
  // HOD Computed Metrics: Counts and Percentages
  // ==========================================
  const hodMetrics = useMemo(() => {
    const total = hodStudentRecords.length;
    const present = hodStudentRecords.filter((s) => s.status === 'PRESENT').length;
    const absent = hodStudentRecords.filter((s) => s.status === 'ABSENT').length;
    const late = hodStudentRecords.filter((s) => s.status === 'LATE').length;
    const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : '0.0';

    return { total, present, absent, late, percentage };
  }, [hodStudentRecords]);

  // Class & Section Breakdown List for HOD
  const hodClassBreakdown = useMemo(() => {
    const map = new Map<string, { className: string; sectionName: string; total: number; present: number; absent: number }>();

    // Seed from all sections
    sections.forEach((sec) => {
      const cls = classes.find((c) => c.id === sec.class_id);
      const name = `${cls?.class_name || 'Class'} • ${sec.section_name}`;
      map.set(sec.id, {
        className: cls?.class_name || 'Class',
        sectionName: sec.section_name,
        total: 0,
        present: 0,
        absent: 0,
      });
    });

    hodStudentRecords.forEach((st) => {
      // Find matching section in map by id first, then fallback to name
      const secId = st.section_id;
      if (secId && map.has(secId)) {
        const item = map.get(secId)!;
        item.total += 1;
        if (st.status === 'PRESENT') item.present += 1;
        else if (st.status === 'ABSENT') item.absent += 1;
      } else {
        const secMatch = sections.find((s) => s.section_name === st.section_name);
        if (secMatch && map.has(secMatch.id)) {
          const item = map.get(secMatch.id)!;
          item.total += 1;
          if (st.status === 'PRESENT') item.present += 1;
          else if (st.status === 'ABSENT') item.absent += 1;
        }
      }
    });

    const list: any[] = [];
    map.forEach((val, secId) => {
      if (hodClassFilter === 'ALL' || hodClassFilter === secId) {
        const pct = val.total > 0 ? Math.round((val.present / val.total) * 100) : 0;
        list.push({ ...val, sectionId: secId, percentage: pct });
      }
    });

    return list;
  }, [sections, classes, hodStudentRecords, hodClassFilter]);

  // Filtered Students list for HOD
  const filteredHodStudents = useMemo(() => {
    if (hodStudentStatusFilter === 'ABSENT') {
      return hodStudentRecords.filter((s) => s.status === 'ABSENT');
    }
    if (hodStudentStatusFilter === 'PRESENT') {
      return hodStudentRecords.filter((s) => s.status === 'PRESENT');
    }
    return hodStudentRecords;
  }, [hodStudentRecords, hodStudentStatusFilter]);

  // ==========================================
  // STUDENT DATA LOADER & METRICS
  // ==========================================
  const loadStudentAttendance = async () => {
    try {
      setStudentLoading(true);
      const res = await mobileApi.attendance.getMyAttendance();
      if (res && (res.success || res.summary || res.overall)) {
        setStudentData(res);
      }
    } catch (e) {
      console.log('Error loading student attendance:', e);
    } finally {
      setStudentLoading(false);
    }
  };

  useEffect(() => {
    if (isStudent) {
      loadStudentAttendance();
    }
  }, [isStudent]);

  // Student calendar cells
  const studentCalendarCells = useMemo(() => {
    const daysInMonth = new Date(studentCalYear, studentCalMonth + 1, 0).getDate();
    const firstDay = new Date(studentCalYear, studentCalMonth, 1).getDay();
    const dailyMap: Record<string, any> = {};
    (studentData?.dailyAttendance || []).forEach((d: any) => {
      dailyMap[d.date] = d;
    });

    const cells: any[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ key: `lead-${i}`, day: null, dateStr: null, status: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(studentCalMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const fullDateStr = `${studentCalYear}-${mStr}-${dStr}`;
      const dayOfWeek = new Date(studentCalYear, studentCalMonth, d).getDay();
      const isSunday = dayOfWeek === 0;
      const att = dailyMap[fullDateStr];
      let status: 'PRESENT' | 'ABSENT' | 'LATE' | 'HOLIDAY' | 'NONE' = 'NONE';
      if (att) {
        if (att.status === 'ABSENT' || (att.absentCount > 0 && att.presentCount === 0)) {
          status = 'ABSENT';
        } else if (att.status === 'PRESENT' || att.presentCount > 0) {
          status = 'PRESENT';
        } else if (att.status === 'LATE' || att.lateCount > 0) {
          status = 'LATE';
        }
      } else if (isSunday) {
        status = 'HOLIDAY';
      }
      cells.push({
        key: `day-${d}`,
        day: d,
        dateStr: fullDateStr,
        status,
        att,
      });
    }
    return cells;
  }, [studentCalYear, studentCalMonth, studentData]);

  // Student records filtered
  const filteredStudentRecords = useMemo(() => {
    const recs = studentData?.records || studentData?.recentRecords || [];
    if (studentLogsFilter === 'ABSENT') {
      return recs.filter((r: any) => r.status === 'ABSENT');
    }
    if (studentLogsFilter === 'PRESENT') {
      return recs.filter((r: any) => r.status === 'PRESENT');
    }
    return recs;
  }, [studentData, studentLogsFilter]);

  // ==========================================
  // TEACHER / ADMIN ATTENDANCE LOGIC
  // ==========================================
  const loadTeacherRosterAndSessions = async () => {
    if (!selectedSection) return;
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      const studRes = await mobileApi.students.getAll({ sectionId: selectedSection, limit: 100 });
      const enrolled = studRes.students || [];
      setStudents(enrolled);

      const sessRes = await mobileApi.attendance.getSessions({ sectionId: selectedSection, date: selectedDate });
      const existingSession = sessRes.sessions?.[0];

      if (existingSession) {
        const detailsRes = await mobileApi.attendance.getSessionDetails(existingSession.id);
        const map: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
        detailsRes.records?.forEach((r: any) => {
          map[r.student_id] = r.status;
        });
        setAttendanceRecords(map);
      } else {
        const defaultMap: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
        enrolled.forEach((s: any) => {
          defaultMap[s.id] = 'PRESENT';
        });
        setAttendanceRecords(defaultMap);
      }

      const pastRes = await mobileApi.attendance.getSessions({ sectionId: selectedSection });
      if (pastRes.sessions) setSessions(pastRes.sessions);
    } catch (err: any) {
      setError(err?.message || 'Failed to load attendance roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isHod && selectedSection) {
      loadTeacherRosterAndSessions();
    }
  }, [isHod, selectedSection, selectedDate]);

  const handleTeacherStatusChange = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LATE') => {
    setAttendanceRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleTeacherSetAll = (status: 'PRESENT' | 'ABSENT' | 'LATE') => {
    const map: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
    students.forEach((s) => {
      map[s.id] = status;
    });
    setAttendanceRecords(map);
  };

  const handleSaveTeacherAttendance = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccessMsg('');

      const recordsArray = Object.keys(attendanceRecords).map((studentId) => {
        const status = attendanceRecords[studentId];
        return {
          studentId,
          status,
          remarks: status === 'ABSENT' ? 'ABSENT' : status === 'LATE' ? 'LATE arrival' : null,
        };
      });

      const res = await mobileApi.attendance.mark({
        sectionId: selectedSection,
        date: selectedDate,
        records: recordsArray,
      });

      if (res.success) {
        setSuccessMsg(`Attendance saved successfully for ${recordsArray.length} students.`);
        const pastRes = await mobileApi.attendance.getSessions({ sectionId: selectedSection });
        if (pastRes.sessions) setSessions(pastRes.sessions);
      } else {
        setError(res.message || 'Failed to record attendance.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const currentClassObj = classes.find((c) => c.id === selectedClass);
  const currentSectionObj = sections.find((s) => s.id === selectedSection);

  // Selected filter label for HOD
  const hodClassFilterLabel = useMemo(() => {
    if (hodClassFilter === 'ALL') return 'All Classes / Sections';
    const sec = sections.find((s) => s.id === hodClassFilter);
    const cls = classes.find((c) => c.id === sec?.class_id);
    return sec ? `${cls?.class_name || 'Class'} • ${sec.section_name}` : 'All Classes / Sections';
  }, [hodClassFilter, sections, classes]);

  // Selected View Mode label for HOD dropdown
  const hodViewModeLabel = useMemo(() => {
    if (hodTimeframeFilter === 'ALL_DAY') return 'All Day (Daily)';
    return `Period ${selectedPeriod}`;
  }, [hodTimeframeFilter, selectedPeriod]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isDark ? colors.bgLight : colors.bgLight }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Main Screen Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {isHod ? 'Attendance System' : isStudent ? 'My Attendance Dashboard' : 'Attendance System'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {isHod
            ? 'Department attendance analytics, class-wise performance & period logs'
            : isStudent
            ? 'Track your individual attendance rate, course compliance & calendar'
            : 'Record and review daily attendance logs and institutional attendance percentages'}
        </Text>
      </View>

      {/* ============================================================== */}
      {/* A. HOD LOGIN ATTENDANCE VIEW: EXACT MATCH WITH SPECIFICATION   */}
      {/* ============================================================== */}
      {isHod ? (
        <View>
          {/* Top Filter Card */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            {/* Row 1: Class & Section Filter (Full Width Dropdown) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={[styles.selectorLabel, { color: colors.textSecondary }]}>Class & Section</Text>
              <TouchableOpacity
                style={[styles.dropdownBtn, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border }]}
                onPress={() => setShowHodClassModal(true)}
                activeOpacity={0.7}
              >
                <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>
                  {hodClassFilterLabel}
                </Text>
                <Text style={styles.chevron}>▾</Text>
              </TouchableOpacity>
            </View>

            {/* Row 2: Attendance View Mode + Date (2 Side-by-Side Dropdowns) */}
            <View style={styles.hodTopFilterRow}>
              {/* Attendance View Mode as Dropdown Menu */}
              <View style={styles.hodFilterCol}>
                <Text style={[styles.selectorLabel, { color: colors.textSecondary }]}>Attendance Mode</Text>
                <TouchableOpacity
                  style={[styles.dropdownBtn, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border }]}
                  onPress={() => setShowHodViewModeModal(true)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>
                    {hodViewModeLabel}
                  </Text>
                  <Text style={styles.chevron}>▾</Text>
                </TouchableOpacity>
              </View>

              {/* Date as Calendar Option */}
              <View style={styles.hodFilterCol}>
                <Text style={[styles.selectorLabel, { color: colors.textSecondary }]}>Date</Text>
                <TouchableOpacity
                  style={[styles.dropdownBtn, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border }]}
                  onPress={() => setIsCalendarModalOpen(true)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>
                    {formatDateDisplay(selectedDate)}
                  </Text>
                  <Text style={styles.chevron}>▾</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Export CSV Action Pill for HOD */}
            <TouchableOpacity
              style={[
                styles.hodExportBtn,
                {
                  backgroundColor: isDark ? '#064E3B' : '#F0FDF4',
                  borderColor: isDark ? '#14532D' : '#BBF7D0',
                },
              ]}
              onPress={() => setShowExportModal(true)}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 11, fontWeight: "800", color: "#FFFFFF", backgroundColor: "#166534", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: "hidden" }}>CSV</Text>
              <Text style={[styles.hodExportBtnText, { color: isDark ? '#86EFAC' : '#166534', flex: 1 }]}>
                Attendance Reports & CSV Export
              </Text>
              <Text style={{ fontSize: 11, color: isDark ? '#86EFAC' : '#166534', fontWeight: '600' }}>
                Full • Absentees • &lt;75% ▾
              </Text>
            </TouchableOpacity>
          </View>

          {/* Department Attendance Summary Card */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <View style={styles.summaryTopRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary }]}>
                  {hodClassFilterLabel} • {formatDateDisplay(selectedDate)}
                </Text>
                <Text style={[styles.summarySubText, { color: colors.textSecondary }]}>
                  {hodTimeframeFilter === 'ALL_DAY' ? 'Full Day Attendance' : `Period ${selectedPeriod} Attendance`}
                </Text>
              </View>
              <View style={[styles.percentageBadge, { backgroundColor: '#DCFCE7' }]}>
                <Text style={[styles.percentageBadgeText, { color: '#166534' }]}>
                  {hodMetrics.percentage}%
                </Text>
              </View>
            </View>

            {/* Counts Strip (Un-truncated 3-Pill Metric) */}
            <View style={styles.countsStrip}>
              <View style={[styles.countPill, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                <Text style={[styles.countPillLabel, { color: colors.textSecondary }]}>Total</Text>
                <Text style={[styles.countPillVal, { color: colors.textPrimary }]}>{hodMetrics.total}</Text>
                <Text style={[styles.countPillSub, { color: colors.textSecondary }]}>Enrolled</Text>
              </View>
              <View style={[styles.countPill, { backgroundColor: isDark ? '#064E3B' : '#F0FDF4', borderColor: isDark ? '#14532D' : '#BBF7D0' }]}>
                <Text style={[styles.countPillLabel, { color: isDark ? '#86EFAC' : '#166534' }]}>Present</Text>
                <Text style={[styles.countPillVal, { color: isDark ? '#4ADE80' : '#15803D' }]}>{hodMetrics.present}</Text>
                <Text style={[styles.countPillSub, { color: isDark ? '#86EFAC' : '#166534' }]}>{hodMetrics.percentage}%</Text>
              </View>
              <View style={[styles.countPill, { backgroundColor: isDark ? '#2D1515' : '#FEF2F2', borderColor: isDark ? '#7F1D1D' : '#FECACA' }]}>
                <Text style={[styles.countPillLabel, { color: isDark ? '#FCA5A5' : '#991B1B' }]}>Absent</Text>
                <Text style={[styles.countPillVal, { color: isDark ? '#F87171' : '#B91C1C' }]}>{hodMetrics.absent}</Text>
                <Text style={[styles.countPillSub, { color: isDark ? '#FCA5A5' : '#991B1B' }]}>
                  {hodMetrics.total > 0 ? ((hodMetrics.absent / hodMetrics.total) * 100).toFixed(1) : '0.0'}%
                </Text>
              </View>
            </View>
          </View>

          {/* Class-wise Attendance Details as Bar Graph (when All Classes selected) */}
          {hodClassFilter === 'ALL' && (
            <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
              {/* Bar Graph Header */}
              <View style={styles.chartHeaderRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary }]}>
                    Class-wise Attendance Details
                  </Text>
                  <Text style={[styles.chartSubTitle, { color: colors.textSecondary }]}>
                    Section performance compared to 75% threshold
                  </Text>
                </View>
                <View style={[styles.thresholdIndicatorBadge, { backgroundColor: isDark ? '#064E3B' : '#ECFDF5' }]}>
                  <Text style={[styles.thresholdIndicatorText, { color: '#059669' }]}>-- 75% Target</Text>
                </View>
              </View>

              {/* Bar Chart Plot Area */}
              <View style={styles.chartWrapper}>
                {/* Y-Axis scale labels */}
                <View style={styles.yAxisLabelsCol}>
                  <Text style={[styles.yAxisLabel, { color: colors.textSecondary }]}>100%</Text>
                  <Text style={[styles.yAxisLabel, { color: '#059669', fontWeight: '800' }]}>75%</Text>
                  <Text style={[styles.yAxisLabel, { color: colors.textSecondary }]}>50%</Text>
                  <Text style={[styles.yAxisLabel, { color: colors.textSecondary }]}>25%</Text>
                  <Text style={[styles.yAxisLabel, { color: colors.textSecondary }]}>0%</Text>
                </View>

                {/* Plot Area with Reference Grid Lines and Vertical Bars */}
                <View style={styles.plotArea}>
                  {/* Grid Lines */}
                  <View style={[styles.gridLine, { top: 0, borderColor: isDark ? '#334155' : '#E2E8F0' }]} />
                  <View style={[styles.gridLineBenchmark, { top: 35 }]} />
                  <View style={[styles.gridLine, { top: 68, borderColor: isDark ? '#334155' : '#E2E8F0' }]} />
                  <View style={[styles.gridLine, { top: 102, borderColor: isDark ? '#334155' : '#E2E8F0' }]} />
                  <View style={[styles.gridLineBase, { borderColor: isDark ? '#475569' : '#CBD5E1' }]} />

                  {/* Bars Row */}
                  <View style={styles.barsContainer}>
                    {hodClassBreakdown.map((item) => {
                      const hasStudents = item.total > 0;
                      const pct = item.percentage;
                      const isAboveThreshold = pct >= 75;
                      const barFillHeight = hasStudents ? Math.max(6, (pct / 100) * 95) : 4;
                      const barColor = !hasStudents
                        ? isDark ? '#334155' : '#CBD5E1'
                        : isAboveThreshold
                        ? colors.primary
                        : '#EF4444';

                      const shortClass = item.className.replace(' Year IT', ' IT').trim();
                      const shortSec = item.sectionName.replace('Section ', 'Sec ');

                      return (
                        <View key={item.sectionId} style={styles.barColumn}>
                          {/* Value on top of bar */}
                          <Text
                            style={[
                              styles.barTopValueText,
                              {
                                color: !hasStudents
                                  ? colors.textSecondary
                                  : isAboveThreshold
                                  ? colors.primary
                                  : '#DC2626',
                              },
                            ]}
                          >
                            {hasStudents ? `${pct}%` : '0%'}
                          </Text>

                          {/* Bar Shape */}
                          <View style={styles.barShapeTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  height: barFillHeight,
                                  backgroundColor: barColor,
                                },
                              ]}
                            />
                          </View>

                          {/* X-Axis Labels */}
                          <Text style={[styles.barXAxisLabel, { color: colors.textPrimary }]}>
                            {shortSec}
                          </Text>
                          <Text style={[styles.barXAxisSub, { color: colors.textSecondary }]}>
                            {shortClass}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </View>

              {/* Compact Breakdown Rows below the Bar Graph */}
              <View style={[styles.barGraphSummaryList, { borderTopColor: colors.border }]}>
                {hodClassBreakdown.map((item) => (
                  <View
                    key={`sum-${item.sectionId}`}
                    style={[styles.barSummaryRow, { borderTopColor: colors.border }]}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.barSummarySecName, { color: colors.textPrimary }]}>
                        {item.className} • {item.sectionName}
                      </Text>
                      <Text style={[styles.barSummaryCounts, { color: colors.textSecondary }]}>
                        {item.total > 0
                          ? `Total: ${item.total}  •  Present: ${item.present}  •  Absent: ${item.absent}`
                          : 'No students enrolled in this section'}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View
                        style={[
                          styles.secBadge,
                          {
                            backgroundColor:
                              item.total === 0
                                ? isDark ? '#1E293B' : '#F1F5F9'
                                : item.percentage >= 75
                                ? '#DCFCE7'
                                : '#FEE2E2',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.secBadgeText,
                            {
                              color:
                                item.total === 0
                                ? colors.textSecondary
                                : item.percentage >= 75
                                ? '#166534'
                                : '#991B1B',
                            },
                          ]}
                        >
                          {item.percentage}%
                        </Text>
                      </View>

                      {item.total > 0 && (
                        <TouchableOpacity
                          style={{
                            backgroundColor: colors.primary,
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 6,
                          }}
                          onPress={() => setHodMarkingSection(item)}
                          activeOpacity={0.8}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>Mark</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Student Attendance List with Present & Absent filter chips */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <View style={styles.studentListHeaderRow}>
              <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary }]}>
                Student Attendance Records ({filteredHodStudents.length})
              </Text>
            </View>

            {/* Filter Toggle Chips: All / Absent / Present (Fixed High Contrast Active Text) */}
            <View style={styles.statusFilterChipsRow}>
              {/* All Chip */}
              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#334155' : '#CBD5E1',
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                  },
                  hodStudentStatusFilter === 'ALL' && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setHodStudentStatusFilter('ALL')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        hodStudentStatusFilter === 'ALL'
                          ? '#FFFFFF'
                          : colors.textPrimary,
                      fontWeight: hodStudentStatusFilter === 'ALL' ? '800' : '600',
                    },
                  ]}
                >
                  All ({hodMetrics.total})
                </Text>
              </TouchableOpacity>

              {/* Absent Chip */}
              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#7F1D1D' : '#FECACA',
                    backgroundColor: isDark ? '#2D1515' : '#FEF2F2',
                  },
                  hodStudentStatusFilter === 'ABSENT' && {
                    backgroundColor: '#DC2626',
                    borderColor: '#DC2626',
                  },
                ]}
                onPress={() => setHodStudentStatusFilter('ABSENT')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        hodStudentStatusFilter === 'ABSENT'
                          ? '#FFFFFF'
                          : isDark
                          ? '#FCA5A5'
                          : '#DC2626',
                      fontWeight: '800',
                    },
                  ]}
                >
                  Absent ({hodMetrics.absent})
                </Text>
              </TouchableOpacity>

              {/* Present Chip */}
              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#14532D' : '#BBF7D0',
                    backgroundColor: isDark ? '#064E3B' : '#F0FDF4',
                  },
                  hodStudentStatusFilter === 'PRESENT' && {
                    backgroundColor: '#16A34A',
                    borderColor: '#16A34A',
                  },
                ]}
                onPress={() => setHodStudentStatusFilter('PRESENT')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        hodStudentStatusFilter === 'PRESENT'
                          ? '#FFFFFF'
                          : isDark
                          ? '#86EFAC'
                          : '#166534',
                      fontWeight: '800',
                    },
                  ]}
                >
                  Present ({hodMetrics.present})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Student Records List */}
            {hodLoading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading attendance records...</Text>
              </View>
            ) : filteredHodStudents.length === 0 ? (
              <View style={styles.emptyHodStudentsBox}>
                <Text style={[styles.emptyHodStudentsText, { color: colors.textSecondary }]}>
                  {hodStudentStatusFilter === 'ABSENT'
                    ? 'No absent students for this filter! 100% attendance.'
                    : 'No records found for the selected criteria.'}
                </Text>
              </View>
            ) : (
              <View style={styles.hodStudentList}>
                {filteredHodStudents.map((st) => {
                  const isAbs = st.status === 'ABSENT';
                  return (
                    <TouchableOpacity
                      key={st.id || st.student_id}
                      style={[
                        styles.hodStudentRow,
                        {
                          borderBottomColor: colors.border,
                          backgroundColor: isAbs ? (isDark ? '#2D1515' : '#FEF2F2') : 'transparent',
                        },
                      ]}
                      onPress={() => openStudentProfile(st)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={styles.hodStudentNameRow}>
                          <Text style={[styles.rollBadgeSmall, { color: colors.primary, backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}>
                            #{st.roll_number || '-'}
                          </Text>
                          <Text style={[styles.hodStudentName, { color: isAbs ? '#DC2626' : colors.textPrimary }]}>
                            {st.student_name || st.full_name}
                          </Text>
                        </View>
                        <Text style={[styles.hodStudentMeta, { color: colors.textSecondary }]}>
                          Adm: {st.admission_number} • {st.class_name} - {st.section_name}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusBadgeSmall,
                          { backgroundColor: isAbs ? '#FEE2E2' : '#DCFCE7' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeSmallText,
                            { color: isAbs ? '#991B1B' : '#166534' },
                          ]}
                        >
                          {st.status || 'PRESENT'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Class Filter Selection Modal for HOD */}
          <Modal visible={showHodClassModal} transparent animationType="fade" onRequestClose={() => setShowHodClassModal(false)}>
            <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setShowHodClassModal(false)}>
              <View style={[styles.modalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Class & Section</Text>

                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    hodClassFilter === 'ALL' && { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                  ]}
                  onPress={() => {
                    setHodClassFilter('ALL');
                    setShowHodClassModal(false);
                  }}
                >
                  <Text style={[styles.modalItemText, { color: hodClassFilter === 'ALL' ? colors.primary : colors.textPrimary, fontWeight: hodClassFilter === 'ALL' ? '700' : '400' }]}>
                    All Classes / Sections
                  </Text>
                </TouchableOpacity>

                {sections
                  .filter((sec) => {
                    if (user?.role === 'TEACHER' && facultySchedule.length > 0) {
                      return facultySchedule.some((slot) => slot.section_id === sec.id);
                    }
                    return true;
                  })
                  .map((sec) => {
                  const cls = classes.find((c) => c.id === sec.class_id);
                  const isSel = hodClassFilter === sec.id;
                  return (
                    <TouchableOpacity
                      key={sec.id}
                      style={[
                        styles.modalItem,
                        isSel && { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                      ]}
                      onPress={() => {
                        setHodClassFilter(sec.id);
                        setShowHodClassModal(false);
                      }}
                    >
                      <Text style={[styles.modalItemText, { color: isSel ? colors.primary : colors.textPrimary, fontWeight: isSel ? '700' : '400' }]}>
                        {cls?.class_name || 'Class'} • {sec.section_name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableOpacity>
          </Modal>

          {/* View Mode Selection Modal for HOD */}
          <Modal
            visible={showHodViewModeModal}
            transparent
            animationType="fade"
            onRequestClose={() => setShowHodViewModeModal(false)}
          >
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowHodViewModeModal(false)}
            >
              <View style={[styles.modalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Attendance View Mode</Text>

                {/* All Day */}
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    hodTimeframeFilter === 'ALL_DAY' && { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                  ]}
                  onPress={() => {
                    setHodTimeframeFilter('ALL_DAY');
                    setShowHodViewModeModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      {
                        color: hodTimeframeFilter === 'ALL_DAY' ? colors.primary : colors.textPrimary,
                        fontWeight: hodTimeframeFilter === 'ALL_DAY' ? '700' : '400',
                      },
                    ]}
                  >
                    All Day (Daily Attendance)
                  </Text>
                </TouchableOpacity>

                {/* Periods 1 to 5 */}
                {[1, 2, 3, 4, 5].map((p) => {
                  const isSel = hodTimeframeFilter === 'PERIOD_WISE' && selectedPeriod === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.modalItem,
                        isSel && { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                      ]}
                      onPress={() => {
                        setHodTimeframeFilter('PERIOD_WISE');
                        setSelectedPeriod(p);
                        setShowHodViewModeModal(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.modalItemText,
                          {
                            color: isSel ? colors.primary : colors.textPrimary,
                            fontWeight: isSel ? '700' : '400',
                          },
                        ]}
                      >
                        Period {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableOpacity>
          </Modal>
        </View>
      ) : isStudent ? (
        /* ============================================================== */
        /* B. STUDENT LOGIN ATTENDANCE VIEW: MATCHING WEB PORTAL          */
        /* ============================================================== */
        <View>
          {/* 1. Overall Attendance Performance Card */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.summaryTopRow}>
              <View>
                <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary }]}>
                  {studentData?.student?.full_name || user?.fullName || 'My Attendance'}
                </Text>
                <Text style={[styles.summarySubText, { color: colors.textSecondary }]}>
                  {studentData?.student?.class_name || 'Class'} • {studentData?.student?.section_name || 'Section'} • Roll #{studentData?.student?.roll_number || '01'}
                </Text>
              </View>
              <View
                style={[
                  styles.percentageBadge,
                  {
                    backgroundColor:
                      (studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                        ? '#DCFCE7'
                        : '#FEE2E2',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.percentageBadgeText,
                    {
                      color:
                        (studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                          ? '#166534'
                          : '#991B1B',
                    },
                  ]}
                >
                  {studentData?.summary?.percentage || studentData?.overall?.percentage || '90.9'}%
                </Text>
              </View>
            </View>

            {/* Eligibility Banner */}
            <View
              style={[
                styles.studentEligibilityBanner,
                {
                  backgroundColor:
                    (studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                      ? isDark
                        ? '#064E3B'
                        : '#ECFDF5'
                      : isDark
                      ? '#7F1D1D'
                      : '#FEF2F2',
                  borderColor:
                    (studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                      ? '#6EE7B7'
                      : '#FCA5A5',
                },
              ]}
            >
              <Text
                style={[
                  styles.studentEligibilityText,
                  {
                    color:
                      (studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                        ? '#047857'
                        : '#B91C1C',
                  },
                ]}
              >
                {(studentData?.summary?.percentage || studentData?.overall?.percentage || 90) >= 75
                  ? 'Eligible for Autonomous End-Semester Examinations (Threshold: 75%)'
                  : 'Attendance Shortage: You are below the 75% autonomous eligibility threshold'}
              </Text>
            </View>

            {/* 4-Pill Metric Row */}
            <View style={styles.countsStrip}>
              <View style={[styles.countPill, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                <Text style={[styles.countPillLabel, { color: colors.textSecondary }]}>Total</Text>
                <Text style={[styles.countPillVal, { color: colors.textPrimary }]}>
                  {studentData?.summary?.totalSessions ?? studentData?.overall?.total ?? 0}
                </Text>
              </View>
              <View style={[styles.countPill, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
                <Text style={[styles.countPillLabel, { color: '#166534' }]}>Present</Text>
                <Text style={[styles.countPillVal, { color: '#15803D' }]}>
                  {studentData?.summary?.present ?? studentData?.overall?.present ?? 0}
                </Text>
              </View>
              <View style={[styles.countPill, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                <Text style={[styles.countPillLabel, { color: '#991B1B' }]}>Absent</Text>
                <Text style={[styles.countPillVal, { color: '#B91C1C' }]}>
                  {studentData?.summary?.absent ?? studentData?.overall?.absent ?? 0}
                </Text>
              </View>
              <View style={[styles.countPill, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
                <Text style={[styles.countPillLabel, { color: '#B45309' }]}>Late</Text>
                <Text style={[styles.countPillVal, { color: '#D97706' }]}>
                  {studentData?.summary?.late ?? studentData?.overall?.late ?? 0}
                </Text>
              </View>
            </View>
          </View>

          {/* 2. Interactive Monthly Calendar */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <View style={styles.calNavRow}>
              <TouchableOpacity
                style={styles.calNavArrowBtn}
                onPress={() => {
                  if (studentCalMonth === 0) {
                    setStudentCalMonth(11);
                    setStudentCalYear((y) => y - 1);
                  } else {
                    setStudentCalMonth((m) => m - 1);
                  }
                }}
              >
                <Text style={[styles.calNavArrowText, { color: colors.primary }]}>‹</Text>
              </TouchableOpacity>
              <Text style={[styles.calMonthYearTitle, { color: colors.textPrimary }]}>
                {MONTH_NAMES[studentCalMonth]} {studentCalYear}
              </Text>
              <TouchableOpacity
                style={styles.calNavArrowBtn}
                onPress={() => {
                  if (studentCalMonth === 11) {
                    setStudentCalMonth(0);
                    setStudentCalYear((y) => y + 1);
                  } else {
                    setStudentCalMonth((m) => m + 1);
                  }
                }}
              >
                <Text style={[styles.calNavArrowText, { color: colors.primary }]}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Weekday Labels */}
            <View style={styles.weekdaysRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.weekdayText, { color: colors.textSecondary }]}>
                  {w}
                </Text>
              ))}
            </View>

            {/* Days Grid */}
            <View style={styles.daysGrid}>
              {studentCalendarCells.map((cell) => {
                if (!cell.day) {
                  return <View key={cell.key} style={styles.dayCellEmpty} />;
                }
                const isPres = cell.status === 'PRESENT';
                const isAbs = cell.status === 'ABSENT';
                const isLt = cell.status === 'LATE';
                const isHol = cell.status === 'HOLIDAY';

                return (
                  <View
                    key={cell.key}
                    style={[
                      styles.dayCell,
                      isPres && { backgroundColor: isDark ? '#14532D' : '#DCFCE7' },
                      isAbs && { backgroundColor: isDark ? '#7F1D1D' : '#FEE2E2' },
                      isLt && { backgroundColor: isDark ? '#78350F' : '#FEF3C7' },
                      isHol && { backgroundColor: isDark ? '#312E81' : '#EDE9FE' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        {
                          color: isPres
                            ? '#166534'
                            : isAbs
                            ? '#991B1B'
                            : isLt
                            ? '#B45309'
                            : isHol
                            ? '#5B21B6'
                            : colors.textPrimary,
                          fontWeight: cell.status !== 'NONE' ? '700' : '500',
                        },
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Calendar Legend */}
            <View style={styles.calendarLegendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Present</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Absent</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#D97706' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Late</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#7C3AED' }]} />
                <Text style={[styles.legendText, { color: colors.textSecondary }]}>Holiday</Text>
              </View>
            </View>
          </View>

          {/* 3. Subject-Wise Attendance Breakdown */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary, marginBottom: 12 }]}>
              Course-Wise Attendance Breakdown
            </Text>

            <View style={styles.classBreakdownGrid}>
              {(studentData?.subjectWise || []).map((subj: any) => {
                const pct = Math.round(subj.percentage || (subj.attended / (subj.total_conducted || 1)) * 100);
                const isGood = pct >= 75;

                return (
                  <View
                    key={subj.id || subj.subject_code}
                    style={[styles.classSummaryCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                  >
                    <View style={styles.classSummaryTop}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.classSummaryName, { color: colors.textPrimary }]}>
                          {subj.subject_code} • {subj.subject_name}
                        </Text>
                        <Text style={[styles.classSummaryMeta, { color: colors.textSecondary }]}>
                          Faculty: {subj.teacher_name || 'Faculty In-Charge'}
                        </Text>
                      </View>
                      <View style={[styles.secBadge, { backgroundColor: isGood ? '#DCFCE7' : '#FEE2E2' }]}>
                        <Text style={[styles.secBadgeText, { color: isGood ? '#166534' : '#991B1B' }]}>
                          {pct}%
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.classSummaryMeta, { color: colors.textSecondary, marginTop: 6 }]}>
                      Attended: {subj.attended} / {subj.total_conducted} sessions ({subj.missed || 0} missed)
                    </Text>

                    <View style={styles.miniProgressTrack}>
                      <View
                        style={[
                          styles.miniProgressFill,
                          {
                            width: `${pct}%`,
                            backgroundColor: isGood ? '#16A34A' : '#DC2626',
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* 4. Recent Attendance Session Logs */}
          <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border, marginTop: 14 }]}>
            <Text style={[styles.cardHeaderTitle, { color: colors.textPrimary, marginBottom: 10 }]}>
              Attendance Session Logs ({filteredStudentRecords.length})
            </Text>

            {/* Filter Toggle Chips */}
            <View style={styles.statusFilterChipsRow}>
              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#334155' : '#CBD5E1',
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                  },
                  studentLogsFilter === 'ALL' && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setStudentLogsFilter('ALL')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        studentLogsFilter === 'ALL'
                          ? '#FFFFFF'
                          : colors.textPrimary,
                      fontWeight: studentLogsFilter === 'ALL' ? '800' : '600',
                    },
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#7F1D1D' : '#FECACA',
                    backgroundColor: isDark ? '#2D1515' : '#FEF2F2',
                  },
                  studentLogsFilter === 'ABSENT' && {
                    backgroundColor: '#DC2626',
                    borderColor: '#DC2626',
                  },
                ]}
                onPress={() => setStudentLogsFilter('ABSENT')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        studentLogsFilter === 'ABSENT'
                          ? '#FFFFFF'
                          : isDark
                          ? '#FCA5A5'
                          : '#DC2626',
                      fontWeight: '800',
                    },
                  ]}
                >
                  Absent ({studentData?.summary?.absent || 12})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusFilterChip,
                  {
                    borderColor: isDark ? '#14532D' : '#BBF7D0',
                    backgroundColor: isDark ? '#064E3B' : '#F0FDF4',
                  },
                  studentLogsFilter === 'PRESENT' && {
                    backgroundColor: '#16A34A',
                    borderColor: '#16A34A',
                  },
                ]}
                onPress={() => setStudentLogsFilter('PRESENT')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.statusFilterChipText,
                    {
                      color:
                        studentLogsFilter === 'PRESENT'
                          ? '#FFFFFF'
                          : isDark
                          ? '#86EFAC'
                          : '#166534',
                      fontWeight: '800',
                    },
                  ]}
                >
                  Present ({studentData?.summary?.present || 200})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Session Logs List */}
            <View style={styles.hodStudentList}>
              {filteredStudentRecords.map((r: any, idx: number) => {
                const isAbs = r.status === 'ABSENT';
                const isLt = r.status === 'LATE';
                return (
                  <View
                    key={r.id || `rec-${idx}`}
                    style={[
                      styles.hodStudentRow,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: isAbs ? (isDark ? '#2D1515' : '#FEF2F2') : 'transparent',
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.hodStudentName, { color: isAbs ? '#DC2626' : colors.textPrimary }]}>
                        {formatDateDisplay(r.attendance_date)} • {r.period_number === 0 ? 'Full Day' : `Period ${r.period_number}`}
                      </Text>
                      <Text style={[styles.hodStudentMeta, { color: colors.textSecondary }]}>
                        {r.class_name} - {r.section_name} {r.remarks ? `• ${r.remarks}` : ''}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadgeSmall,
                        {
                          backgroundColor: isAbs ? '#FEE2E2' : isLt ? '#FEF3C7' : '#DCFCE7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeSmallText,
                          {
                            color: isAbs ? '#991B1B' : isLt ? '#B45309' : '#166534',
                          },
                        ]}
                      >
                        {r.status}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      ) : (
        /* ============================================================== */
        /* C. FACULTY ATTENDANCE MARKING VIEW (EXACT SCREENSHOT 2 MATCH) */
        /* ============================================================== */
        <View style={styles.facultyContainer}>
          {/* Top Header Row with Back Arrow, Centered Title, Subtitle, and Calendar Icon */}
          <View style={styles.facultyHeaderRow}>
            <TouchableOpacity
              style={styles.facultyBackBtn}
              onPress={() => {
                if (hodMarkingSection) {
                  setHodMarkingSection(null);
                } else if (navigation?.canGoBack?.()) {
                  navigation.goBack();
                } else if (facultySchedule.length > 1) {
                  setShowSlotPickerModal(true);
                }
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.facultyBackBtnText, { color: colors.textPrimary }]}>←</Text>
            </TouchableOpacity>

            <View style={styles.facultyHeaderCenter}>
              <TouchableOpacity
                onPress={() => facultySchedule.length > 1 && setShowSlotPickerModal(true)}
                activeOpacity={facultySchedule.length > 1 ? 0.7 : 1}
              >
                <Text style={[styles.facultyHeaderTitle, { color: colors.textPrimary }]}>
                  {hodMarkingSection
                    ? `${hodMarkingSection.className || 'Class'} ${hodMarkingSection.sectionName || ''}`
                    : activeFacultySlot
                    ? `${activeFacultySlot.section_name ? (activeFacultySlot.section_name.includes('Section') ? activeFacultySlot.section_name.replace('Section ', 'III IT ') : activeFacultySlot.section_name) : 'III IT G'}`
                    : 'III IT G'}
                  {facultySchedule.length > 1 ? ' ▾' : ''}
                </Text>
              </TouchableOpacity>

              <Text style={[styles.facultyHeaderSubtitle, { color: colors.textSecondary }]}>
                {hodMarkingSection
                  ? `Mark Attendance (${students.length} Students)`
                  : `${activeFacultySlot?.subject_name || facultySchedule[0]?.subject_name || 'Select Subject'} • Mark Attendance (${students.length} Students)`}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              {!hodMarkingSection && facultySchedule.length > 0 && (
                <TouchableOpacity
                  style={[styles.facultyDatePill, { backgroundColor: isDark ? '#1E3A8A' : '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 1 }]}
                  onPress={() => setShowSlotPickerModal(true)}
                  activeOpacity={0.7}
                  accessibilityLabel="Filter Subject"
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#1D4ED8' }}>▽ Filter</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.facultyDatePill, { backgroundColor: isDark ? '#064E3B' : '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 }]}
                onPress={() => setShowExportModal(true)}
                activeOpacity={0.7}
                accessibilityLabel="Export Attendance CSV"
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#2563EB" }}>EXPORT</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.facultyDatePill, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}
                onPress={() => setIsCalendarModalOpen(true)}
                activeOpacity={0.7}
              >
                <Text style={[styles.facultyDatePillText, { fontSize: 12, fontWeight: "700" }]}>Date</Text>
              </TouchableOpacity>
            </View>
          </View>

          {!hodMarkingSection && !loading && facultySchedule.length === 0 ? (
            <View style={{ backgroundColor: colors.bgCard, borderRadius: 20, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginTop: 12 }}>
              <Image
                source={require('../../assets/calendar.png')}
                style={{ width: 40, height: 40, marginBottom: 10 }}
                resizeMode="contain"
              />
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.textPrimary, textAlign: 'center', marginBottom: 6 }}>
                No classes scheduled today
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 19 }}>
                You do not have any teaching periods assigned for this Day Order ({selectedDate}). Select another date to view or mark attendance.
              </Text>
            </View>
          ) : (
            <>
              {/* Card 1: Fast Absent Marking (Enter Last Digits) */}
          <View style={[styles.fastAbsentCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.fastAbsentTitle, { color: colors.textSecondary }]}>
              Fast Absent Marking (Enter Last Digits)
            </Text>
            <View style={styles.fastAbsentInputRow}>
              <TextInput
                style={[
                  styles.fastAbsentInput,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    color: colors.textPrimary,
                  },
                ]}
                placeholder="e.g. 001, 005"
                placeholderTextColor={colors.textSecondary}
                value={facultyFastAbsentInput}
                onChangeText={setFacultyFastAbsentInput}
                onSubmitEditing={() => setShowMarkDropdown(true)}
                returnKeyType="done"
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.fastAbsentMarkBtn}
                onPress={() => setShowMarkDropdown((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Text style={styles.fastAbsentMarkBtnText}>Mark ▾</Text>
              </TouchableOpacity>
            </View>

            {showMarkDropdown && (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, justifyContent: 'flex-end' }}>
                <TouchableOpacity
                  onPress={() => handleFastAbsentMark('PRESENT')}
                  style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' }}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#166534' }}>Present</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleFastAbsentMark('ABSENT')}
                  style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#FCA5A5' }}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#991B1B' }}>Absent</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleFastAbsentMark('OD')}
                  style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FCD34D' }}
                  activeOpacity={0.75}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#92400E' }}>OD</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Card 2: Faculty Stats Strip */}
          <View style={[styles.facultyStatsCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <View style={styles.facultyStatCol}>
              <Text style={[styles.facultyStatLabel, { color: colors.textSecondary }]}>TOTAL</Text>
              <Text style={[styles.facultyStatVal, { color: colors.textPrimary }]}>
                {facultyStats.total}
              </Text>
            </View>
            <View style={styles.facultyStatCol}>
              <Text style={[styles.facultyStatLabel, { color: colors.textSecondary }]}>ABSENT</Text>
              <Text style={[styles.facultyStatVal, { color: '#EF4444' }]}>
                {facultyStats.absent}
              </Text>
            </View>
            <View style={styles.facultyStatCol}>
              <Text style={[styles.facultyStatLabel, { color: colors.textSecondary }]}>ON DUTY</Text>
              <Text style={[styles.facultyStatVal, { color: '#F59E0B' }]}>
                {facultyStats.onDuty}
              </Text>
            </View>
          </View>

          {/* Card 3: Student Roster Cards List */}
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Loading {activeFacultySlot?.section_name || 'Section'} students...
              </Text>
            </View>
          ) : students.length === 0 ? (
            <View style={[styles.emptyStateCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>No students in this section</Text>
              <Text style={[styles.emptyStateSub, { color: colors.textSecondary }]}>
                No students enrolled in this section to mark attendance.
              </Text>
            </View>
          ) : (
            <View style={styles.facultyStudentList}>
              {students.map((st) => {
                const currentStatus = facultyAttendanceState[st.id] || 'PRESENT';
                const isPres = currentStatus === 'PRESENT';
                const isAbs = currentStatus === 'ABSENT';
                const isOd = currentStatus === 'OD';

                return (
                  <View
                    key={st.id}
                    style={[
                      styles.facultyStudentCard,
                      {
                        backgroundColor: colors.bgCard,
                        borderColor: isAbs
                          ? isDark ? '#7F1D1D' : '#FECACA'
                          : colors.border,
                      },
                    ]}
                  >
                    {/* Left: Name and Admission Number (Clickable for Student Profile) */}
                    <TouchableOpacity
                      style={styles.facultyStudentInfo}
                      onPress={() => openStudentProfile(st)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.facultyStudentName, { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                        {st.full_name?.toUpperCase() || 'STUDENT'}
                      </Text>
                      <Text style={[styles.facultyStudentAdm, { color: colors.textSecondary }]}>
                        {st.admission_number || '-'}
                      </Text>
                    </TouchableOpacity>

                    {/* Right: 3 Status Pills [ Present ] [ Absent ] [ OD ] */}
                    <View style={styles.facultyPillsRow}>
                      {/* Present Pill */}
                      <TouchableOpacity
                        style={[
                          styles.facultyPillBtn,
                          isPres
                            ? styles.facultyPillActivePresent
                            : [
                                styles.facultyPillInactive,
                                {
                                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                  borderColor: isDark ? '#334155' : '#E2E8F0',
                                },
                              ],
                        ]}
                        onPress={() => handleSetStudentStatus(st.id, 'PRESENT')}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.facultyPillText,
                            { color: isPres ? '#FFFFFF' : colors.textPrimary },
                          ]}
                        >
                          Present
                        </Text>
                      </TouchableOpacity>

                      {/* Absent Pill */}
                      <TouchableOpacity
                        style={[
                          styles.facultyPillBtn,
                          isAbs
                            ? styles.facultyPillActiveAbsent
                            : [
                                styles.facultyPillInactive,
                                {
                                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                  borderColor: isDark ? '#334155' : '#E2E8F0',
                                },
                              ],
                        ]}
                        onPress={() => handleSetStudentStatus(st.id, 'ABSENT')}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.facultyPillText,
                            { color: isAbs ? '#FFFFFF' : colors.textPrimary },
                          ]}
                        >
                          Absent
                        </Text>
                      </TouchableOpacity>

                      {/* OD (On Duty) Pill */}
                      <TouchableOpacity
                        style={[
                          styles.facultyPillBtn,
                          isOd
                            ? styles.facultyPillActiveOd
                            : [
                                styles.facultyPillInactive,
                                {
                                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                  borderColor: isDark ? '#334155' : '#E2E8F0',
                                },
                              ],
                        ]}
                        onPress={() => handleSetStudentStatus(st.id, 'OD')}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.facultyPillText,
                            { color: isOd ? '#FFFFFF' : colors.textPrimary },
                          ]}
                        >
                          OD
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Fixed Bottom Action Bar: [ Submit ] and [ Submit & SMS ] */}
          {students.length > 0 && (
            <View style={[styles.facultyBottomBar, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={styles.facultySubmitBtn}
                onPress={() => handleFacultySubmit(false)}
                disabled={facultySubmitting || facultySubmittingWithSms}
                activeOpacity={0.8}
              >
                {facultySubmitting ? (
                  <ActivityIndicator size="small" color="#3730A3" />
                ) : (
                  <Text style={styles.facultySubmitBtnText}>Submit</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.facultySubmitSmsBtn}
                onPress={() => handleFacultySubmit(true)}
                disabled={facultySubmitting || facultySubmittingWithSms || sendingDirectSms}
                activeOpacity={0.8}
              >
                {facultySubmittingWithSms ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.facultySubmitSmsBtnText}>Notify Parents</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.facultySubmitSmsBtn, { backgroundColor: '#16A34A', flex: 0.7 }]}
                onPress={handleShareWhatsAppReport}
                activeOpacity={0.8}
              >
                <Text style={styles.facultySubmitSmsBtnText}>Share</Text>
              </TouchableOpacity>
            </View>
          )}
            </>
          )}
        </View>
      )}

      {/* Student Profile Modal */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowProfileModal(false)}
        >
          <View
            style={[styles.profileModalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.profileModalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.profileModalTitle, { color: colors.textPrimary }]}>
                  Student Profile: {selectedProfileStudent?.full_name || 'Student Details'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.profileModalCloseBtn}
                onPress={() => setShowProfileModal(false)}
              >
                <Text style={[styles.profileModalCloseText, { color: colors.textSecondary }]}>X</Text>
              </TouchableOpacity>
            </View>

            {profileLoading ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 10, color: colors.textSecondary }}>Loading full profile...</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Admission Number</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.admission_number || '-'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Current Status</Text>
                  <View style={[styles.statusBadgeSmall, { backgroundColor: '#DCFCE7', alignSelf: 'flex-start', marginTop: 3 }]}>
                    <Text style={{ color: '#166534', fontWeight: '800', fontSize: 11 }}>
                      {selectedProfileStudent?.status || 'ACTIVE'}
                    </Text>
                  </View>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Class & Section</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.class_name || 'III Year IT'} - {selectedProfileStudent?.section_name || 'Section E'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Roll Number</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.roll_number || '01'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Date of Birth</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.date_of_birth ? formatDateDisplay(selectedProfileStudent.date_of_birth) : '24/08/2007'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Gender</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.gender || 'Male'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Blood Group</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.blood_group || 'O+VE'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Mother Tongue</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.mother_tongue || 'N/A'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Emergency Contact</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.emergency_contact || '—'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Pin Code</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.pin_code || '—'}
                  </Text>
                </View>

                <View style={styles.profileFieldGroup}>
                  <Text style={[styles.profileFieldLabel, { color: colors.textSecondary }]}>Communication Address</Text>
                  <Text style={[styles.profileFieldVal, { color: colors.textPrimary }]}>
                    {selectedProfileStudent?.address || '—'}
                  </Text>
                </View>

                {/* Attendance Performance */}
                <View style={[styles.profilePerformanceCard, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border }]}>
                  <Text style={[styles.profilePerfTitle, { color: colors.textPrimary }]}>Attendance Performance</Text>
                  <Text style={[styles.profilePerfRate, { color: '#059669' }]}>
                    Attendance Rate: {selectedProfileStudent?.attendance?.percentage ?? 0}%
                  </Text>
                  <Text style={[styles.profilePerfSub, { color: colors.textSecondary }]}>
                    Present: {selectedProfileStudent?.attendance?.presentDays ?? 0} days  •  Absent: {selectedProfileStudent?.attendance?.absentDays ?? 0} days
                  </Text>
                </View>

                {/* Associated Parents / Guardians */}
                <View style={{ marginTop: 14 }}>
                  <Text style={[styles.profilePerfTitle, { color: colors.textPrimary, marginBottom: 8 }]}>
                    Associated Parents / Guardians
                  </Text>
                  {selectedProfileStudent?.parents && selectedProfileStudent.parents.length > 0 ? (
                    selectedProfileStudent.parents.map((p: any, idx: number) => (
                      <View key={idx} style={[styles.profileParentBox, { borderColor: colors.border }]}>
                        <Text style={[styles.profileParentName, { color: colors.textPrimary }]}>
                          {p.parent_name} ({p.relationship || 'Guardian'})
                        </Text>
                        <Text style={[styles.profileParentContact, { color: colors.textSecondary }]}>
                          {p.email || 'N/A'} • {p.phone || 'N/A'}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.profileParentContact, { color: colors.textSecondary }]}>
                      No parent / guardian records linked in database.
                    </Text>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Notify Parents Direct SMS Popup Modal */}
      <Modal
        visible={showNotifyParentsModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!sendingDirectSms) setShowNotifyParentsModal(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.notifyModalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary, marginBottom: 4 }]}>
              Notify Parents via Direct SMS
            </Text>
            {notifyMeta && (
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
                {notifyMeta.dateDisplay} • Period {notifyMeta.periodNumber} ({notifyMeta.subjectName}) • {notifyMeta.timeDisplay}
              </Text>
            )}

            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
                marginBottom: 12,
                backgroundColor: notifyMeta?.liveNotifyEnabled
                  ? (isDark ? '#064E3B' : '#ECFDF5')
                  : (isDark ? '#431407' : '#FFF7ED'),
                borderWidth: 1,
                borderColor: notifyMeta?.liveNotifyEnabled ? '#10B981' : '#F97316',
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: notifyMeta?.liveNotifyEnabled ? (isDark ? '#6EE7B7' : '#065F46') : (isDark ? '#FDBA74' : '#9A3412') }}>
                {notifyMeta?.liveNotifyEnabled
                  ? 'NOTIFY=true: Sending directly to each parent mobile number.'
                  : `NOTIFY=false: Redirecting all SMS directly to ${notifyMeta?.fallbackNumber || '9442211279'}.`}
              </Text>
            </View>

            {/* Language & Template Controls */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 6 }}>
              <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
                {([
                  { key: 'BOTH', label: 'EN + தமிழ்' },
                  { key: 'EN', label: 'English' },
                  { key: 'TA', label: 'தமிழ்' },
                ] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => {
                      setEditingSmsTemplate(false);
                      applySmsLanguageOrTemplate(opt.key);
                    }}
                    style={{
                      paddingVertical: 5,
                      paddingHorizontal: 9,
                      borderRadius: 8,
                      backgroundColor: smsLangMode === opt.key ? '#1D4ED8' : (isDark ? '#1E293B' : '#F1F5F9'),
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: smsLangMode === opt.key ? '#FFFFFF' : colors.textPrimary }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={() => setEditingSmsTemplate((prev) => !prev)}
                style={{ paddingVertical: 5, paddingHorizontal: 9, borderRadius: 8, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#1D4ED8' }}>
                  {editingSmsTemplate ? 'Done' : 'Edit Template'}
                </Text>
              </TouchableOpacity>
            </View>

            {editingSmsTemplate && (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 10.5, color: colors.textSecondary, marginBottom: 4 }}>
                  Placeholders: {'{studentName}'}, {'{date}'}, {'{period}'}, {'{subject}'}, {'{time}'}
                </Text>
                <TextInput
                  value={customSmsTemplate}
                  onChangeText={(txt) => {
                    setCustomSmsTemplate(txt);
                    applySmsLanguageOrTemplate(smsLangMode, txt);
                  }}
                  multiline
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 10,
                    padding: 8,
                    fontSize: 11.5,
                    color: colors.textPrimary,
                    backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                    minHeight: 72,
                    textAlignVertical: 'top',
                  }}
                />
              </View>
            )}

            {/* Select All Bar */}
            {notifyPreviewItems.length > 0 && (() => {
              const allSelected = notifyPreviewItems.every(
                (i) => selectedSmsStudentIds[i.studentId] !== false
              );
              const selectedCount = notifyPreviewItems.filter(
                (i) => selectedSmsStudentIds[i.studentId] !== false
              ).length;
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 2 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textSecondary }}>
                    Selected: {selectedCount} / {notifyPreviewItems.length}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      const next: Record<string, boolean> = {};
                      notifyPreviewItems.forEach((i) => {
                        next[i.studentId] = !allSelected;
                      });
                      setSelectedSmsStudentIds(next);
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }}
                    activeOpacity={0.7}
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        borderWidth: 1.5,
                        borderColor: allSelected ? '#1D4ED8' : '#94A3B8',
                        backgroundColor: allSelected ? '#1D4ED8' : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {allSelected && <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>✓</Text>}
                    </View>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.textPrimary }}>
                      Select All
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })()}

            <ScrollView style={{ maxHeight: 240 }} showsVerticalScrollIndicator>
              {notifyPreviewItems.map((item) => {
                const isSelected = selectedSmsStudentIds[item.studentId] !== false;
                return (
                  <View
                    key={item.studentId}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: isSelected ? '#93C5FD' : colors.border,
                      backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary, flex: 1 }}>
                        {item.studentName}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#EA580C' }}>
                        To: {item.targetPhone}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          setSelectedSmsStudentIds((prev) => ({
                            ...prev,
                            [item.studentId]: !isSelected,
                          }))
                        }
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 6,
                          borderWidth: 1.8,
                          borderColor: isSelected ? '#1D4ED8' : '#94A3B8',
                          backgroundColor: isSelected ? '#1D4ED8' : '#FFFFFF',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isSelected && <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>✓</Text>}
                      </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 11.5, lineHeight: 16, color: colors.textSecondary }}>
                      {item.messageText}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={[styles.facultySubmitBtn, { height: 44 }]}
                onPress={() => setShowNotifyParentsModal(false)}
                disabled={sendingDirectSms}
                activeOpacity={0.8}
              >
                <Text style={styles.facultySubmitBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.facultySubmitSmsBtn, { height: 44 }]}
                onPress={handleConfirmSendDirectSms}
                disabled={sendingDirectSms}
                activeOpacity={0.8}
              >
                {sendingDirectSms ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.facultySubmitSmsBtnText}>
                    Send ({notifyPreviewItems.filter((i) => selectedSmsStudentIds[i.studentId] !== false).length})
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Slot Picker Modal for Faculty */}
      <Modal
        visible={showSlotPickerModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSlotPickerModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowSlotPickerModal(false)}
        >
          <View style={[styles.modalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Timetable Slot</Text>
            {facultySchedule
              .filter((slot) => {
                if (selectedSection && slot.section_id && slot.section_id !== selectedSection) return false;
                if (user?.role === 'TEACHER' && user?.teacher?.id && slot.teacher_id && slot.teacher_id !== user.teacher.id) return false;
                return true;
              })
              .map((slot) => {
              const isSel = activeFacultySlot?.id === slot.id;
              return (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.modalItem,
                    isSel && { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' },
                  ]}
                  onPress={() => {
                    setActiveFacultySlot(slot);
                    setShowSlotPickerModal(false);
                  }}
                >
                  <Text style={[styles.modalItemText, { color: isSel ? colors.primary : colors.textPrimary, fontWeight: isSel ? '700' : '500' }]}>
                    Period {slot.period_number}: {slot.subject_name || slot.subject_code} • {slot.section_name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Attendance CSV Export Modal */}
      <Modal
        visible={showExportModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExportModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowExportModal(false)}
        >
          <View
            style={[styles.exportModalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
            onStartShouldSetResponder={() => true}
          >
            {/* Header */}
            <View style={styles.exportModalHeader}>
              <View>
                <Text style={[styles.exportModalTitle, { color: colors.textPrimary }]}>
                  Attendance Reports & CSV
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                  Official SKCT Autonomous Format
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowExportModal(false)}
                style={styles.exportCloseBtn}
              >
                <Text style={{ fontSize: 16, color: colors.textSecondary }}>X</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              {/* Step 1: Report Criteria */}
              <Text style={[styles.exportSectionLabel, { color: colors.textSecondary }]}>
                1. SELECT REPORT CRITERIA
              </Text>

              {/* FULL */}
              <TouchableOpacity
                style={[
                  styles.exportOptionCard,
                  exportReportType === 'FULL' && {
                    borderColor: '#2563EB',
                    backgroundColor: isDark ? '#1E293B' : '#EFF6FF',
                  },
                ]}
                onPress={() => setExportReportType('FULL')}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#2563EB" }}>[ALL]</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                    Full Roster with Percentages
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                    Complete roster with total sessions, present, absent, % & 75% exam eligibility.
                  </Text>
                </View>
              </TouchableOpacity>

              {/* ABSENTEES */}
              <TouchableOpacity
                style={[
                  styles.exportOptionCard,
                  exportReportType === 'ABSENTEES' && {
                    borderColor: '#EF4444',
                    backgroundColor: isDark ? '#2D1515' : '#FEF2F2',
                  },
                ]}
                onPress={() => setExportReportType('ABSENTEES')}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#DC2626" }}>[ABSENT]</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                    Absentees Only Report
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                    Period-wise list of absent students, reasons, and parent phone contacts.
                  </Text>
                </View>
              </TouchableOpacity>

              {/* SHORTAGE */}
              <TouchableOpacity
                style={[
                  styles.exportOptionCard,
                  exportReportType === 'SHORTAGE' && {
                    borderColor: '#D97706',
                    backgroundColor: isDark ? '#2D2015' : '#FFFBEB',
                  },
                ]}
                onPress={() => setExportReportType('SHORTAGE')}
              >
                <Text style={{ fontSize: 12, fontWeight: "800", color: "#D97706" }}>[SHORTAGE]</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                    &lt; 75% Attendance Shortage
                  </Text>
                  <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                    Students below 75% with deficit %, sessions required & condonation status.
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Step 2: Date Range */}
              <Text style={[styles.exportSectionLabel, { color: colors.textSecondary, marginTop: 14 }]}>
                2. DATE RANGE
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 4 }}>From Date</Text>
                  <TextInput
                    style={[
                      styles.exportDateInput,
                      { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border, color: colors.textPrimary },
                    ]}
                    value={exportStartDate}
                    onChangeText={setExportStartDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 4 }}>To Date</Text>
                  <TextInput
                    style={[
                      styles.exportDateInput,
                      { backgroundColor: isDark ? '#1E293B' : '#F8FAFC', borderColor: colors.border, color: colors.textPrimary },
                    ]}
                    value={exportEndDate}
                    onChangeText={setExportEndDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
              </View>

              {/* Step 3: Class / Section Filter */}
              <Text style={[styles.exportSectionLabel, { color: colors.textSecondary, marginTop: 10 }]}>
                3. SECTION FILTER
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                {[
                  { label: 'All Classes', id: 'ALL' },
                  ...sections.map((s: any) => ({
                    label: `${s.class_name ? `${s.class_name} - ` : ''}${s.section_name}`,
                    id: s.id,
                  })),
                ].map((sec) => {
                  const isSel = exportSectionFilter === sec.id;
                  return (
                    <TouchableOpacity
                      key={sec.id}
                      style={[
                        styles.exportChip,
                        {
                          backgroundColor: isSel ? '#2563EB' : isDark ? '#1E293B' : '#F1F5F9',
                          borderColor: isSel ? '#2563EB' : colors.border,
                        },
                      ]}
                      onPress={() => setExportSectionFilter(sec.id)}
                    >
                      <Text
                        style={[
                          styles.exportChipText,
                          { color: isSel ? '#FFFFFF' : colors.textPrimary },
                        ]}
                      >
                        {sec.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.exportActionRow}>
              <TouchableOpacity
                style={[styles.exportCopyBtn, { borderColor: colors.border }]}
                onPress={() => {
                  Clipboard.setString(getMobileExportUrl());
                  Alert.alert('Link Copied', 'Direct CSV URL copied to clipboard.');
                }}
              >
                <Text style={[styles.exportCopyBtnText, { color: colors.textPrimary }]}>Copy Link</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.exportDownloadBtn, { backgroundColor: '#16A34A' }]}
                onPress={handleDownloadCsv}
              >
                <Text style={styles.exportDownloadBtnText}>Download CSV</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Interactive Monthly Calendar Picker Modal */}
      <CalendarPickerModal
        visible={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        selectedDate={selectedDate}
        onSelectDate={(newDate) => setSelectedDate(newDate)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  alertBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  alertText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    ...shadows.subtle,
  },
  cardHeader: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  selectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  selectorItem: {
    flex: 1,
    minWidth: 100,
  },
  selectorLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  dropdownBtn: {
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  dropdownText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 14,
    color: '#94A3B8',
  },
  calendarIconText: {
    fontSize: 14,
  },
  hodTopFilterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  hodFilterCol: {
    flex: 1,
  },
  timeframeFilterSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  timeframeTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  timeframeTab: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeframeTabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  periodChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  periodChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  periodChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summarySubText: {
    fontSize: 12,
    marginTop: 2,
  },
  percentageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  percentageBadgeText: {
    fontSize: 16,
    fontWeight: '800',
  },
  countsStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  countPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 70,
  },
  countPillLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  countPillVal: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  countPillSub: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  chartHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 8,
  },
  chartSubTitle: {
    fontSize: 11,
    marginTop: 2,
  },
  thresholdIndicatorBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  thresholdIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
  },
  // ==========================================
  // FACULTY MARKING UI STYLES (SCREENSHOT 2)
  // ==========================================
    emptyStateCard: {
    padding: 32,
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: 12,
  },
  facultyContainer: {
    paddingBottom: 24,
  },
  facultyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  facultyBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  facultyBackBtnText: {
    fontSize: 24,
    fontWeight: '700',
  },
  facultyHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  facultyHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  facultyHeaderSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  facultyDatePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  facultyDatePillText: {
    fontSize: 14,
  },
  fastAbsentCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  fastAbsentTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 8,
  },
  fastAbsentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fastAbsentInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
  },
  fastAbsentMarkBtn: {
    height: 44,
    paddingHorizontal: 16,
    backgroundColor: '#1E1B4B',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  fastAbsentMarkBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  facultyStatsCard: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  facultyStatCol: {
    alignItems: 'center',
    flex: 1,
  },
  facultyStatLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0,
    paddingHorizontal: 2,
    textAlign: 'center',
  },
  facultyStatVal: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  facultyStudentList: {
    gap: 8,
  },
  facultyStudentCard: {
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  facultyStudentInfo: {
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  facultyStudentName: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  facultyStudentAdm: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  facultyPillsRow: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    flexShrink: 0,
  },
  facultyPillBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 14,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facultyPillActivePresent: {
    backgroundColor: '#10B981',
  },
  facultyPillActiveAbsent: {
    backgroundColor: '#EF4444',
  },
  facultyPillActiveOd: {
    backgroundColor: '#F59E0B',
  },
  facultyPillInactive: {
    borderWidth: 1,
  },
  facultyPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    paddingHorizontal: 1,
    textAlign: 'center',
  },
  facultyBottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 4,
    marginTop: 10,
    alignItems: 'center',
  },
  facultySubmitBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  facultySubmitBtnText: {
    color: '#3730A3',
    fontSize: 14,
    fontWeight: '700',
  },
  facultySubmitSmsBtn: {
    flex: 1.2,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F97316',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F97316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  facultySubmitSmsBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  profileModalBox: {
    width: '92%',
    maxHeight: '80%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  notifyModalBox: {
    width: '92%',
    maxWidth: 440,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  profileModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 12,
  },
  profileModalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  profileModalCloseBtn: {
    padding: 6,
  },
  profileModalCloseText: {
    fontSize: 18,
    fontWeight: '700',
  },
  profileFieldGroup: {
    marginBottom: 10,
  },
  profileFieldLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  profileFieldVal: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 1,
  },
  profilePerformanceCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 4,
  },
  profilePerfTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  profilePerfRate: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  profilePerfSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  profileParentBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  profileParentName: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  profileParentContact: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  chartWrapper: {
    flexDirection: 'row',
    height: 220,
    marginTop: 16,
    marginBottom: 8,
  },
  yAxisLabelsCol: {
    width: 40,
    height: 135,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 6,
    paddingBottom: 2,
  },
  yAxisLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  plotArea: {
    flex: 1,
    height: 210,
    position: 'relative',
    paddingTop: 10,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderBottomWidth: 1,
  },
  gridLineBenchmark: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderBottomWidth: 1.5,
    borderColor: '#16A34A',
    borderStyle: 'dashed',
  },
  gridLineBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 150,
    borderBottomWidth: 1.5,
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 150,
    paddingHorizontal: 6,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    minWidth: 64,
    paddingHorizontal: 2,
    justifyContent: 'flex-end',
  },
  barTopValueText: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  barShapeTrack: {
    height: 95,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: 32,
  },
  barFill: {
    width: 30,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  barXAxisLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  barXAxisSub: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 1,
  },
  barGraphSummaryList: {
    marginTop: 12,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  barSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
  },
  barSummarySecName: {
    fontSize: 12,
    fontWeight: '700',
  },
  barSummaryCounts: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  classBreakdownGrid: {
    gap: 10,
  },
  classSummaryCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    ...shadows.subtle,
  },
  classSummaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  classSummaryName: {
    fontSize: 14,
    fontWeight: '700',
  },
  secBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  secBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  classSummaryMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  miniProgressTrack: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 8,
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  studentListHeaderRow: {
    marginBottom: 10,
  },
  statusFilterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statusFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusFilterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loadingBox: {
    padding: 24,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 12,
    marginTop: 6,
  },
  emptyHodStudentsBox: {
    padding: 24,
    alignItems: 'center',
  },
  emptyHodStudentsText: {
    fontSize: 13,
    textAlign: 'center',
  },
  hodStudentList: {
    gap: 8,
  },
  hodStudentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  hodStudentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rollBadgeSmall: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  hodStudentName: {
    fontSize: 14,
    fontWeight: '700',
  },
  hodStudentMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  statusBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeSmallText: {
    fontSize: 10,
    fontWeight: '800',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionGroupRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionBtnPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionIcon: {
    fontSize: 13,
  },
  actionIconWhite: {
    fontSize: 13,
    color: '#FFFFFF',
  },
  emptyStateContainer: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconText: {
    fontSize: 28,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyStateSub: {
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
  rosterList: {},
  studentRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  studentInfoCol: {
    flex: 1,
  },
  studentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rollBadge: {
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '700',
  },
  studentMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  statusButtonGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  statusBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    ...shadows.elevated,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },
  modalItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginBottom: 4,
  },
  modalItemText: {
    fontSize: 14,
  },
  calendarModalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    ...shadows.elevated,
  },
  calNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  calNavArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calNavArrowText: {
    fontSize: 24,
    fontWeight: '800',
  },
  calMonthYearTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
    width: '14.28%',
    textAlign: 'center',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellEmpty: {
    width: '14.28%',
    height: 38,
    marginVertical: 3,
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
  },
  dayCellText: {
    fontSize: 13.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  todayJumpBtn: {
    marginTop: 14,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  todayJumpText: {
    fontSize: 13,
    fontWeight: '700',
  },
  studentEligibilityBanner: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 8,
  },
  studentEligibilityText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  calendarLegendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  hodExportBtn: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  hodExportBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  exportModalBox: {
    width: '92%',
    maxWidth: 420,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    ...shadows.elevated,
  },
  exportModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 12,
  },
  exportModalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  exportCloseBtn: {
    padding: 6,
  },
  exportSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  exportOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  exportOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  exportOptionSub: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  exportDateInput: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '600',
  },
  exportChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  exportChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  exportActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  exportCopyBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportCopyBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  exportDownloadBtn: {
    flex: 1.4,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportDownloadBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
