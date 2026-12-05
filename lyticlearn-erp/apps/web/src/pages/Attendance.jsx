import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import SentSmsLogModal from '../components/attendance/SentSmsLogModal';
import {
  CalendarCheck,
  Check,
  X,
  Clock as ClockIcon,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  BookOpen,
  Filter,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CalendarDays,
  Sun,
  Info,
  MessageSquare,
  Send,
  Copy,
  ExternalLink,
  Phone,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingDown,
  Users
} from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function Attendance() {
  const { user, hasRole } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const canMark = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']);

  // Student-specific state
  const [studentAttendance, setStudentAttendance] = useState(null);
  const [studentLoading, setStudentLoading] = useState(true);
  const [studentError, setStudentError] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(10); // November 2026 (0-indexed: 10 = Nov)
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);

  // Staff / Admin state
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduledSlots, setScheduledSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [calendarInfo, setCalendarInfo] = useState(null);
  const [isRegularTimetableDay, setIsRegularTimetableDay] = useState(true);
  const [calendarReason, setCalendarReason] = useState('');

  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [sessions, setSessions] = useState([]);

  // Absentee Parent SMS Notification State
  const [absentMessages, setAbsentMessages] = useState({});
  const [targetPhones, setTargetPhones] = useState({});
  const [smsSentStatus, setSmsSentStatus] = useState({});
  const [copiedStudentId, setCopiedStudentId] = useState(null);
  const [dispatchingId, setDispatchingId] = useState(null);
  const [batchDispatching, setBatchDispatching] = useState(false);
  const [isSmsLogOpen, setIsSmsLogOpen] = useState(false);

  // CSV Attendance Reports State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportReportType, setExportReportType] = useState('FULL'); // 'FULL' | 'ABSENTEES' | 'SHORTAGE'
  const [exportStartDate, setExportStartDate] = useState('2026-06-01');
  const [exportEndDate, setExportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [exportSectionId, setExportSectionId] = useState('ALL');
  const [isExporting, setIsExporting] = useState(false);

  function getExportUrl() {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
    const cleanBase = backendUrl.endsWith('/') ? backendUrl.slice(0, -1) : backendUrl;
    return `${cleanBase}/attendance/reports/export-csv?type=${exportReportType}&startDate=${exportStartDate}&endDate=${exportEndDate}&sectionId=${exportSectionId}`;
  }

  function handleDownloadAttendanceCSV() {
    setIsExporting(true);
    const url = getExportUrl();
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Attendance_${exportReportType}_${exportStartDate}_to_${exportEndDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setIsExporting(false), 800);
  }

  useEffect(() => {
    if (isStudent) {
      loadStudentAttendance();
    } else {
      loadClassesAndSections();
    }
  }, [isStudent]);

  useEffect(() => {
    if (!isStudent && selectedSection) {
      loadRosterAndSessions();
      loadScheduledSlots();
    }
  }, [selectedSection, selectedDate]);

  async function loadScheduledSlots() {
    try {
      const slotRes = await api.attendance.getScheduledSlots({
        date: selectedDate,
        sectionId: selectedSection,
      });
      if (slotRes?.success) {
        setCalendarInfo(slotRes.calendarInfo || null);
        setIsRegularTimetableDay(slotRes.isRegularTimetableDay !== false);
        setCalendarReason(slotRes.reason || '');
        const slots = slotRes.slots || [];
        setScheduledSlots(slots);
        setSelectedSlotId(slots.length > 0 ? slots[0].timetableEntryId : '');
      }
    } catch {
      // Non-blocking fallback if calendar/slots not configured
    }
  }

  async function loadStudentAttendance() {
    try {
      setStudentLoading(true);
      setStudentError('');
      const res = await api.attendance.getMyAttendance();
      if (res.success) {
        setStudentAttendance(res);
      } else {
        setStudentError(res.message || 'Failed to load attendance.');
      }
    } catch (err) {
      setStudentError(err.message || 'Error communicating with attendance server.');
    } finally {
      setStudentLoading(false);
    }
  }

  async function loadClassesAndSections() {
    try {
      const [clsRes, secRes] = await Promise.all([
        api.academics.getClasses(),
        api.academics.getSections(),
      ]);
      if (clsRes.classes?.length > 0) {
        setClasses(clsRes.classes);
        setSelectedClass(clsRes.classes[0].id);
      }
      if (secRes.sections?.length > 0) {
        setSections(secRes.sections);
        const firstSec = secRes.sections.find((s) => s.class_id === clsRes.classes[0]?.id) || secRes.sections[0];
        if (firstSec) setSelectedSection(firstSec.id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load class configuration.');
    }
  }

  function buildDailyAbsentMessage(student, dateStr) {
    const studentName = student?.full_name || 'Student';
    const regNo = student?.admission_number ? `(${student.admission_number})` : '';
    const currentCls = classes.find((c) => c.id === selectedClass);
    const currentSec = sections.find((s) => s.id === selectedSection);
    const classLabel = `${currentCls?.class_name || student?.class_name || 'Class'}${
      currentSec?.section_name ? ' - ' + currentSec.section_name : student?.section_name ? ' - ' + student.section_name : ''
    }`;

    let formattedDate = dateStr;
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    } catch (e) {}

    return `Dear Parent, your ward ${studentName} ${regNo} of ${classLabel} has been marked ABSENT for attendance on ${formattedDate}. Please contact the school office or class tutor if this is an error.`;
  }

  function openDefaultMessagingApp(phoneNumber, message, studentId) {
    if (!phoneNumber) {
      alert('No phone number is available for this parent. Please check emergency contact or parent profile.');
      return false;
    }
    const cleanPhone = String(phoneNumber).replace(/[^0-9+]/g, '');
    const encodedBody = encodeURIComponent(message);

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const separator = isIOS ? '&' : '?';
    const smsUrl = `sms:${cleanPhone}${separator}body=${encodedBody}`;

    const link = document.createElement('a');
    link.href = smsUrl;
    link.target = '_self';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (document.body.contains(link)) document.body.removeChild(link);
    }, 800);

    if (studentId) {
      setSmsSentStatus((prev) => ({
        ...prev,
        [studentId]: {
          sent: true,
          phone: cleanPhone,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      }));
    }
    return true;
  }

  function copyMessageText(text, studentId) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedStudentId(studentId);
    setTimeout(() => setCopiedStudentId(null), 2500);
  }

  // General Option: Send / Dispatch Message directly via Server Gateway
  async function handleDispatchMessage(studentId, customChannel = 'GENERAL_GATEWAY') {
    const student = students.find((s) => s.id === studentId);
    const activePhone = targetPhones[studentId] || student?.parent_phone || student?.father_phone || student?.mother_phone || student?.emergency_contact;
    const msgText = absentMessages[studentId] || buildDailyAbsentMessage(student, selectedDate);

    if (!activePhone) {
      alert('No phone number is available for this parent.');
      return;
    }

    try {
      setDispatchingId(studentId);
      const res = await api.attendance.dispatchSms({
        studentId,
        recipientPhone: activePhone,
        recipientName: student?.parent_name || student?.father_name || student?.mother_name || 'Parent',
        messageText: msgText,
        channel: customChannel,
        sessionId: null,
      });

      if (res.success) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSmsSentStatus((prev) => ({
          ...prev,
          [studentId]: {
            sent: true,
            phone: activePhone,
            time: timeStr,
            dispatchId: res.dispatchId,
            channel: customChannel,
          },
        }));

        if (customChannel === 'WHATSAPP') {
          const cleanPhone = String(activePhone).replace(/[^0-9]/g, '');
          const waUrl = `https://api.whatsapp.com/send?phone=91${cleanPhone}&text=${encodeURIComponent(msgText)}`;
          window.open(waUrl, '_blank');
        } else if (customChannel === 'DEVICE_SMS') {
          openDefaultMessagingApp(activePhone, msgText, studentId);
        }
      } else {
        alert(res.message || 'Failed to dispatch message.');
      }
    } catch (err) {
      alert('Error dispatching message: ' + err.message);
    } finally {
      setDispatchingId(null);
    }
  }

  // General Option: Dispatch to all absent students at once
  async function handleDispatchAllMessages(absentList) {
    if (!absentList || absentList.length === 0) return;
    try {
      setBatchDispatching(true);
      const payload = absentList.map((s) => {
        const ph = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
        const msg = absentMessages[s.id] || buildDailyAbsentMessage(s, selectedDate);
        return {
          studentId: s.id,
          recipientPhone: ph,
          recipientName: s.parent_name || s.father_name || s.mother_name || 'Parent',
          messageText: msg,
          channel: 'GENERAL_GATEWAY',
        };
      });

      const res = await api.attendance.dispatchBatchSms({
        messages: payload,
      });

      if (res.success) {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setSmsSentStatus((prev) => {
          const updated = { ...prev };
          res.dispatches?.forEach((d) => {
            updated[d.studentId] = {
              sent: true,
              phone: d.recipientPhone,
              time: timeStr,
              dispatchId: d.dispatchId,
              channel: 'GENERAL_GATEWAY',
            };
          });
          return updated;
        });
      }
    } catch (err) {
      alert('Batch dispatch failed: ' + err.message);
    } finally {
      setBatchDispatching(false);
    }
  }

  function handleSendAllAbsentSms(absentList) {
    if (!absentList || absentList.length === 0) return;
    absentList.forEach((s, idx) => {
      const ph = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
      const msg = absentMessages[s.id] || buildDailyAbsentMessage(s, selectedDate);
      setTimeout(() => {
        openDefaultMessagingApp(ph, msg, s.id);
      }, idx * 600);
    });
  }

  async function loadRosterAndSessions() {
    if (!selectedSection) return;
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      const studRes = await api.students.getAll({ sectionId: selectedSection, limit: 100 });
      const enrolled = studRes.students || [];
      setStudents(enrolled);

      const sessRes = await api.attendance.getSessions({ sectionId: selectedSection, date: selectedDate });
      const existingSession = sessRes.sessions?.[0];

      const initialPhones = {};
      const initialMsgs = {};
      const initialSms = {};

      if (existingSession) {
        const detailsRes = await api.attendance.getSession(existingSession.id);
        const map = {};
        detailsRes.records?.forEach((r) => {
          map[r.student_id] = r.status;
          if (r.remarks && r.remarks.includes('SMS')) {
            initialSms[r.student_id] = {
              sent: true,
              time: 'Recorded',
              phone: r.remarks.match(/\((\+?[0-9]+)\)/)?.[1] || '',
            };
          }
        });
        setAttendanceRecords(map);
      } else {
        const defaultMap = {};
        enrolled.forEach((s) => {
          defaultMap[s.id] = 'PRESENT';
        });
        setAttendanceRecords(defaultMap);
      }

      enrolled.forEach((s) => {
        initialPhones[s.id] = s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact || '';
        initialMsgs[s.id] = buildDailyAbsentMessage(s, selectedDate);
      });

      setTargetPhones(initialPhones);
      setAbsentMessages(initialMsgs);
      setSmsSentStatus(initialSms);

      const pastRes = await api.attendance.getSessions({ sectionId: selectedSection });
      if (pastRes.sessions) setSessions(pastRes.sessions);
    } catch (err) {
      setError(err.message || 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  }

  function handleStatusChange(studentId, status) {
    setAttendanceRecords((prev) => ({ ...prev, [studentId]: status }));
    if (status === 'ABSENT') {
      const student = students.find((s) => s.id === studentId);
      if (student) {
        if (!targetPhones[studentId]) {
          setTargetPhones((prev) => ({
            ...prev,
            [studentId]: student.parent_phone || student.father_phone || student.mother_phone || student.emergency_contact || '',
          }));
        }
        if (!absentMessages[studentId]) {
          setAbsentMessages((prev) => ({
            ...prev,
            [studentId]: buildDailyAbsentMessage(student, selectedDate),
          }));
        }
      }
    }
  }

  function setAll(status) {
    const map = {};
    const msgs = { ...absentMessages };
    const phones = { ...targetPhones };

    students.forEach((s) => {
      map[s.id] = status;
      if (status === 'ABSENT') {
        if (!phones[s.id]) {
          phones[s.id] = s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact || '';
        }
        if (!msgs[s.id]) {
          msgs[s.id] = buildDailyAbsentMessage(s, selectedDate);
        }
      }
    });

    setAttendanceRecords(map);
    setTargetPhones(phones);
    setAbsentMessages(msgs);
  }

  async function handleSaveAttendance() {
    try {
      setSaving(true);
      setError('');
      setSuccessMsg('');

      const recordsArray = Object.keys(attendanceRecords).map((studentId) => {
        const status = attendanceRecords[studentId];
        const student = students.find((s) => s.id === studentId);
        let remarks = null;
        if (status === 'ABSENT') {
          const sent = smsSentStatus[studentId];
          const ph = targetPhones[studentId] || student?.parent_phone || student?.father_phone || student?.emergency_contact;
          remarks = sent?.sent
            ? `ABSENT - SMS launched to parent (${sent.phone || ph}) at ${sent.time}`
            : `ABSENT - Parent phone: ${ph || 'Not available'}`;
        } else if (status === 'LATE') {
          remarks = 'LATE arrival';
        }

        return {
          studentId,
          status,
          remarks,
        };
      });

      const activeSlot = scheduledSlots.find((s) => s.timetableEntryId === selectedSlotId) || null;
      const res = await api.attendance.mark({
        sectionId: selectedSection,
        date: selectedDate,
        periodNumber: activeSlot?.periodNumber || undefined,
        subjectId: activeSlot?.subjectId || undefined,
        timetableEntryId: activeSlot?.timetableEntryId || undefined,
        sessionStatus: 'CONDUCTED',
        records: recordsArray,
      });

      if (res.success) {
        const absCount = students.filter((s) => attendanceRecords[s.id] === 'ABSENT').length;
        setSuccessMsg(
          `Attendance saved successfully for ${recordsArray.length} students.${
            absCount > 0 ? ` (${absCount} absentees logged with parent contact details)` : ''
          }`
        );
        const pastRes = await api.attendance.getSessions({ sectionId: selectedSection });
        if (pastRes.sessions) setSessions(pastRes.sessions);
        loadScheduledSlots();
      }
    } catch (err) {
      setError(err.message || 'Failed to record attendance.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelSelectedSession() {
    const activeSlot = scheduledSlots.find((s) => s.timetableEntryId === selectedSlotId);
    if (!activeSlot?.attendanceSessionId) {
      setError('Save or initialize this session before cancelling.');
      return;
    }
    try {
      setSaving(true);
      await api.attendance.updateSessionStatus(activeSlot.attendanceSessionId, {
        sessionStatus: 'CANCELLED',
        reason: 'Cancelled by faculty from Attendance screen',
      });
      setSuccessMsg(`Session P${activeSlot.periodNumber} (${activeSlot.subjectCode}) marked as CANCELLED.`);
      loadScheduledSlots();
    } catch (err) {
      setError(err.message || 'Failed to cancel session.');
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // 1. STUDENT VIEW: Respective Attendance Alone
  // ==========================================
  if (isStudent) {
    if (studentLoading) return <LoadingSpinner message="Retrieving your institutional attendance records..." />;
    if (studentError) return <ErrorMessage message={studentError} onRetry={loadStudentAttendance} />;

    const overall = studentAttendance?.overall || studentAttendance?.summary || { total: 0, present: 0, absent: 0, late: 0, percentage: 0, isEligible: true };
    const subjectWise = studentAttendance?.subjectWise || [];
    const dailyAttendance = studentAttendance?.dailyAttendance || [];
    const holidays = studentAttendance?.holidays || [];
    const academicCalendar = studentAttendance?.academicCalendar || [];
    const recentRecords = studentAttendance?.records || studentAttendance?.recentRecords || [];
    const studentInfo = studentAttendance?.student || {};

    const filteredRecords = recentRecords.filter((r) => {
      if (subjectFilter === 'ALL') return true;
      return r.subject_code === subjectFilter;
    });

    // Lookup maps for fast date checking
    const dailyMap = {};
    dailyAttendance.forEach((d) => {
      dailyMap[d.date] = d;
    });

    const holidaysMap = {};
    holidays.forEach((h) => {
      holidaysMap[h.date] = h;
    });

    const academicMap = {};
    academicCalendar.forEach((c) => {
      academicMap[c.date] = c;
    });

    // Build calendar matrix (STRICTLY CURRENT MONTH DATES ONLY: 1 to daysInMonth, no previous/next month dates)
    const firstDayOfWeek = new Date(calYear, calMonth, 1).getDay(); // 0 = Sunday
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

    const calendarMatrix = [];

    // 1. Blank leading placeholders for day-of-week alignment (no dates from previous month)
    for (let i = 0; i < firstDayOfWeek; i++) {
      calendarMatrix.push({
        isEmpty: true,
        key: `blank-lead-${i}`
      });
    }

    // 2. Days in current month ONLY (1 to daysInMonth)
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const curDate = new Date(calYear, calMonth, d);
      const dayOfWeek = curDate.getDay();
      const isSunday = dayOfWeek === 0;
      const att = dailyMap[dateStr];
      const hol = holidaysMap[dateStr];
      const calDay = academicMap[dateStr];

      let statusType = 'NO_SESSION';
      let statusLabel = 'Regular Day';
      let details = 'No classes or sessions scheduled on this date';

      if (att) {
        if (att.status === 'ABSENT' || (att.absentCount > 0 && att.presentCount === 0)) {
          statusType = 'ABSENT';
          statusLabel = 'Absent';
          details = `Unexcused absence (${att.absentCount} missed period${att.absentCount > 1 ? 's' : ''})`;
        } else if (att.status === 'PRESENT' || att.presentCount > 0) {
          statusType = 'PRESENT';
          statusLabel = 'Present';
          details = `Present (${att.presentCount} period${att.presentCount > 1 ? 's' : ''} attended on schedule)`;
        } else if (att.status === 'LATE' || att.lateCount > 0) {
          statusType = 'LATE';
          statusLabel = 'Late';
          details = `Recorded late (${att.lateCount} period${att.lateCount > 1 ? 's' : ''})`;
        }
      } else if (calDay?.isHoliday || hol) {
        statusType = 'HOLIDAY';
        statusLabel = calDay?.activity || hol?.activity || 'Holiday';
        details = `${calDay?.activity || hol?.activity || 'Holiday'} (SKCT Academic Calendar)`;
      } else if (isSunday) {
        statusType = 'HOLIDAY';
        statusLabel = 'Sunday';
        details = 'Sunday Weekly Institutional Holiday';
      } else if (calDay?.isWorkingDay) {
        statusType = 'NO_SESSION';
        statusLabel = calDay.workingDayCount ? `${calDay.workingDayCount} • Order ${calDay.dayOrder || '-'}` : 'Scheduled Working Day';
        details = `Instructional Day ${calDay.workingDayCount || ''}${calDay.dayOrder ? ` (Day Order ${calDay.dayOrder})` : ''} - Scheduled in SKCT Academic Calendar`;
      }

      calendarMatrix.push({
        day: d,
        date: dateStr,
        isCurrentMonth: true,
        statusType,
        statusLabel,
        details,
        att,
        hol,
        calDay,
        key: `cur-${dateStr}`
      });
    }

    // Monthly attendance metrics (strictly current month days)
    const activeCurDays = calendarMatrix.filter((c) => !c.isEmpty && c.isCurrentMonth);
    const mPresent = activeCurDays.filter((d) => d.statusType === 'PRESENT').length;
    const mAbsent = activeCurDays.filter((d) => d.statusType === 'ABSENT').length;
    const mHolidays = activeCurDays.filter((d) => d.statusType === 'HOLIDAY').length;

    // Academic calendar total working days calculation
    const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
    const monthCalDays = academicCalendar.filter(c => c.date.startsWith(monthPrefix));
    const dbCalWorkingDays = monthCalDays.filter(c => c.isWorkingDay).length;
    const totalWorkingDays = dbCalWorkingDays > 0 ? dbCalWorkingDays : Math.max(0, activeCurDays.length - mHolidays);

    const mWorkingConducted = mPresent + mAbsent;
    const mRate = mWorkingConducted > 0 ? Math.round((mPresent / mWorkingConducted) * 100) : 100;

    function handlePrevMonth() {
      if (calMonth === 0) {
        setCalMonth(11);
        setCalYear((y) => y - 1);
      } else {
        setCalMonth((m) => m - 1);
      }
      setSelectedDayInfo(null);
    }

    function handleNextMonth() {
      if (calMonth === 11) {
        setCalMonth(0);
        setCalYear((y) => y + 1);
      } else {
        setCalMonth((m) => m + 1);
      }
      setSelectedDayInfo(null);
    }

    return (
      <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              My Attendance Dashboard & Calendar
            </h1>
            <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px' }}>
              {user?.institute?.name || 'Academic Portal'} • {[studentInfo.class_name, studentInfo.section_name].filter(Boolean).join(' - ') || '—'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              Register No: <strong style={{ color: '#2563EB' }}>{studentInfo.admission_number || user?.email?.split('@')[0].toUpperCase()}</strong>
            </span>
          </div>
        </div>

        {/* Overall Eligibility Status Banner */}
        <div
          style={{
            background: overall.isEligible
              ? 'linear-gradient(135deg, #065F46 0%, #059669 100%)'
              : 'linear-gradient(135deg, #991B1B 0%, #DC2626 100%)',
            color: '#FFFFFF',
            borderRadius: '16px',
            padding: '24px 28px',
            marginBottom: '24px',
            boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px'
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '12px', fontSize: '11.5px', fontWeight: '700', marginBottom: '8px' }}>
              {overall.isEligible ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {overall.isEligible ? 'ANNA UNIVERSITY / SKCT AUTONOMOUS REGULATIONS' : 'ATTENDANCE SHORTAGE WARNING'}
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', margin: '0 0 6px 0' }}>
              {overall.isEligible
                ? 'Eligible for End-Semester Examinations (>= 75%)'
                : 'Condonation / Detention Risk (< 75% Requirement)'}
            </h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '13.5px' }}>
              {overall.isEligible
                ? 'Your cumulative attendance meets the statutory university attendance criteria for Hall Ticket issuance.'
                : 'Please consult your faculty advisor and Head of Department to submit Medical/OD certificates.'}
            </p>
          </div>

          <div style={{ textAlign: 'right', minWidth: '160px' }}>
            <div style={{ fontSize: '38px', fontWeight: '800', lineHeight: 1 }}>
              {overall.percentage}%
            </div>
            <div style={{ fontSize: '12px', opacity: 0.9, marginTop: '4px', fontWeight: '600' }}>
              Cumulative Attendance
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="stats-grid" style={{ marginBottom: '28px' }}>
          <div className="stat-card" style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: '700', color: 'var(--text-muted)' }}>TOTAL SESSIONS CONDUCTED</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '6px' }}>{overall.total}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Across all courses</div>
          </div>

          <div className="stat-card" style={{ backgroundColor: 'rgba(22, 163, 74, 0.15)', borderRadius: '14px', border: '1px solid rgba(22, 163, 74, 0.3)', padding: '20px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#22C55E' }}>SESSIONS ATTENDED</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: '#22C55E', marginTop: '6px' }}>{overall.present}</div>
            <div style={{ fontSize: '12px', color: '#22C55E', marginTop: '4px' }}>Present & marked on time</div>
          </div>

          <div className="stat-card" style={{ backgroundColor: 'rgba(220, 38, 38, 0.15)', borderRadius: '14px', border: '1px solid rgba(220, 38, 38, 0.3)', padding: '20px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#EF4444' }}>SESSIONS ABSENT</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: '#EF4444', marginTop: '6px' }}>{overall.absent}</div>
            <div style={{ fontSize: '12px', color: '#EF4444', marginTop: '4px' }}>Unexcused absences</div>
          </div>

          <div className="stat-card" style={{ backgroundColor: 'rgba(217, 119, 6, 0.15)', borderRadius: '14px', border: '1px solid rgba(217, 119, 6, 0.3)', padding: '20px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#F59E0B' }}>LATE / TARDY</div>
            <div style={{ fontSize: '28px', fontWeight: '800', color: '#F59E0B', marginTop: '6px' }}>{overall.late}</div>
            <div style={{ fontSize: '12px', color: '#F59E0B', marginTop: '4px' }}>Recorded with condonation</div>
          </div>
        </div>

        {/* CALENDAR SECTION (MATCHING USER SCREENSHOT EXACTLY) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '24px',
          marginBottom: '32px',
          alignItems: 'start'
        }}>
          {/* THE CLEAN MODERN WHITE THEME CALENDAR WIDGET */}
          <div style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            borderRadius: '24px',
            padding: '28px 24px',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-color)',
            maxWidth: '430px',
            width: '100%',
            margin: '0 auto',
            fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
            userSelect: 'none'
          }}>
            {/* Top Navigation Row: <  November 2026  > */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '26px',
              padding: '0 8px'
            }}>
              <button
                type="button"
                onClick={handlePrevMonth}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  transition: 'all 0.15s ease'
                }}
                title="Previous Month"
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#64748B'; e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <ChevronLeft size={26} strokeWidth={2.4} />
              </button>

              <h2 style={{
                fontSize: '22px',
                fontWeight: '700',
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.2px'
              }}>
                {MONTH_NAMES[calMonth]} {calYear}
              </h2>

              <button
                type="button"
                onClick={handleNextMonth}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  transition: 'all 0.15s ease'
                }}
                title="Next Month"
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#64748B'; e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <ChevronRight size={26} strokeWidth={2.4} />
              </button>
            </div>

            {/* Single Letter Weekday Header Row: S  M  T  W  T  F  S */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              textAlign: 'center',
              fontWeight: '700',
              fontSize: '15px',
              color: '#64748B',
              marginBottom: '18px'
            }}>
              <div>S</div>
              <div>M</div>
              <div>T</div>
              <div>W</div>
              <div>T</div>
              <div>F</div>
              <div>S</div>
            </div>

            {/* Dates Grid (7 Columns) with Circular Status Highlights */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              rowGap: '12px',
              columnGap: '4px',
              textAlign: 'center'
            }}>
              {calendarMatrix.map((cell) => {
                if (cell.isEmpty) {
                  return (
                    <div
                      key={cell.key}
                      style={{
                        width: '38px',
                        height: '38px',
                        visibility: 'hidden',
                        padding: '2px'
                      }}
                    />
                  );
                }

                const isSelected = selectedDayInfo?.date === cell.date;

                // Determine Circle Background & Text Color
                let circleBg = 'transparent';
                let circleColor = 'var(--text-primary)';
                let circleBoxShadow = 'none';

                if (cell.statusType === 'ABSENT') {
                  // Solid Bright Red Circle
                  circleBg = '#EF4444';
                  circleColor = '#FFFFFF';
                  circleBoxShadow = '0 2px 10px rgba(239, 68, 68, 0.35)';
                } else if (cell.statusType === 'PRESENT') {
                  // Solid Bright Green Circle
                  circleBg = '#16A34A';
                  circleColor = '#FFFFFF';
                  circleBoxShadow = '0 2px 10px rgba(22, 163, 74, 0.35)';
                } else if (cell.statusType === 'HOLIDAY') {
                  // Solid Bright Yellow Circle with Dark Bold Text
                  circleBg = '#EAB308';
                  circleColor = '#000000';
                  circleBoxShadow = '0 2px 10px rgba(234, 179, 8, 0.35)';
                } else if (cell.statusType === 'LATE') {
                  // Solid Orange Circle
                  circleBg = '#F97316';
                  circleColor = '#FFFFFF';
                  circleBoxShadow = '0 2px 10px rgba(249, 115, 22, 0.35)';
                }

                return (
                  <div
                    key={cell.key}
                    onClick={() => setSelectedDayInfo(cell)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '2px',
                      cursor: 'pointer'
                    }}
                    title={`${cell.date}: ${cell.statusLabel} - ${cell.details}`}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: circleBg,
                        color: circleColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '17px',
                        fontWeight: '700',
                        boxShadow: isSelected ? '0 0 0 3px #2563EB' : circleBoxShadow,
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {cell.day}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COMPANION: CONTROLS, COLOR LEGEND & DAY INSPECTOR */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Quick Month Switcher & Selector */}
            <div style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '20px 22px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  Select Calendar Term
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCalYear(2026);
                    setCalMonth(10); // November 2026
                    setSelectedDayInfo(null);
                  }}
                  className="btn btn-teal btn-sm"
                  style={{ fontSize: '11.5px', padding: '4px 10px', fontWeight: '800' }}
                >
                  Current Month
                </button>
              </div>

              <select
                value={`${calYear}-${calMonth}`}
                onChange={(e) => {
                  const [y, m] = e.target.value.split('-').map(Number);
                  setCalYear(y);
                  setCalMonth(m);
                  setSelectedDayInfo(null);
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '14px',
                  fontWeight: '700',
                  color: 'var(--text-primary)',
                  backgroundColor: 'var(--bg-subtle)',
                  outline: 'none',
                  cursor: 'pointer',
                  marginBottom: '14px'
                }}
              >
                <option value="2026-6">July 2026</option>
                <option value="2026-7">August 2026</option>
                <option value="2026-8">September 2026</option>
                <option value="2026-9">October 2026 (Has Recorded Absences)</option>
                <option value="2026-10">November 2026 (Current Academic Month)</option>
                <option value="2026-11">December 2026 (Has Even Sem Holidays)</option>
                <option value="2027-0">January 2027</option>
                <option value="2027-1">February 2027</option>
                <option value="2027-2">March 2027</option>
                <option value="2027-3">April 2027</option>
              </select>

              {/* Color Code Legend */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', fontSize: '13.5px', fontWeight: '700' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#EF4444' }}>
                    <span>🔴</span>- absent
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#22C55E' }}>
                    <span>🟢</span>- present
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#F59E0B' }}>
                    <span>🟡</span>- holiday
                  </span>
                </div>
              </div>
            </div>

            {/* Monthly Stats Strip */}
            <div style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid var(--border-color)',
              padding: '18px 22px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {MONTH_NAMES[calMonth]} {calYear} Summary
                </span>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', backgroundColor: 'var(--bg-subtle)', padding: '2px 8px', borderRadius: '6px' }}>
                  {activeCurDays.length} Total Days
                </span>
              </div>

              {/* Total Working Days Card from Database Academic Calendar */}
              <div style={{
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                border: '1.5px solid rgba(99, 102, 241, 0.3)',
                marginBottom: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#A5B4FC', fontWeight: '800', letterSpacing: '0.4px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    TOTAL WORKING DAYS
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600', marginTop: '2px' }}>
                    SKCT Academic Calendar
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', lineHeight: 1 }}>
                    {totalWorkingDays} Days
                  </div>
                  {monthCalDays.filter(c => c.isWorkingDay).length > 0 && (
                    <div style={{ fontSize: '10.5px', color: '#818CF8', fontWeight: '700', marginTop: '3px' }}>
                      {monthCalDays.filter(c => c.isWorkingDay)[0]?.workingDayCount} – {monthCalDays.filter(c => c.isWorkingDay).slice(-1)[0]?.workingDayCount}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.15)', border: '1px solid rgba(22, 163, 74, 0.3)' }}>
                  <div style={{ fontSize: '11px', color: '#22C55E', fontWeight: '700' }}>PRESENT</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#22C55E', marginTop: '2px' }}>{mPresent} Days</div>
                </div>
                <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(220, 38, 38, 0.15)', border: '1px solid rgba(220, 38, 38, 0.3)' }}>
                  <div style={{ fontSize: '11px', color: '#F87171', fontWeight: '700' }}>ABSENT</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#EF4444', marginTop: '2px' }}>{mAbsent} Days</div>
                </div>
                <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                  <div style={{ fontSize: '11px', color: '#FBBF24', fontWeight: '700' }}>HOLIDAYS</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#F59E0B', marginTop: '2px' }}>{mHolidays} Days</div>
                </div>
                <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(0, 106, 204, 0.15)', border: '1px solid rgba(0, 106, 204, 0.3)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--brand-l20)', fontWeight: '700' }}>MONTH RATE</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--brand-l20)', marginTop: '2px' }}>{mRate}%</div>
                </div>
              </div>
            </div>

            {/* Selected Date Inspector */}
            {selectedDayInfo && (
              <div style={{
                backgroundColor: selectedDayInfo.statusType === 'ABSENT' ? '#FEF2F2' : selectedDayInfo.statusType === 'PRESENT' ? '#F0FDF4' : selectedDayInfo.statusType === 'HOLIDAY' ? '#FEF9C3' : '#F8FAFC',
                borderRadius: '16px',
                border: `2px solid ${selectedDayInfo.statusType === 'ABSENT' ? '#EF4444' : selectedDayInfo.statusType === 'PRESENT' ? '#16A34A' : selectedDayInfo.statusType === 'HOLIDAY' ? '#EAB308' : '#CBD5E1'}`,
                padding: '16px 20px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {new Date(selectedDayInfo.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                      <span style={{
                        backgroundColor: selectedDayInfo.statusType === 'ABSENT' ? '#DC2626' : selectedDayInfo.statusType === 'PRESENT' ? '#16A34A' : selectedDayInfo.statusType === 'HOLIDAY' ? '#CA8A04' : '#4F46E5',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontWeight: '800',
                        padding: '3px 8px',
                        borderRadius: '6px'
                      }}>
                        {selectedDayInfo.statusLabel}
                      </span>
                      {selectedDayInfo.calDay?.workingDayCount && (
                        <span style={{
                          backgroundColor: '#EEF2FF',
                          color: '#4338CA',
                          border: '1px solid #C7D2FE',
                          fontSize: '11px',
                          fontWeight: '800',
                          padding: '2px 8px',
                          borderRadius: '6px'
                        }}>
                          Day Order: {selectedDayInfo.calDay.dayOrder || '-'} ({selectedDayInfo.calDay.workingDayCount})
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                      {selectedDayInfo.details}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDayInfo(null)}
                    style={{ background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer', fontSize: '16px' }}
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Subject-Wise Attendance Breakdown Table */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden', marginBottom: '32px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                Course-Wise Attendance Breakdown
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '3px 0 0' }}>
                Course code, faculty in-charge, hours conducted, and percentage
              </p>
            </div>
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--brand-l20)', backgroundColor: 'rgba(37, 99, 235, 0.15)', padding: '4px 10px', borderRadius: '6px' }}>
              Minimum 75% Required
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>COURSE CODE</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>COURSE TITLE</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>FACULTY</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>HOURS HELD</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>ATTENDED</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>PERCENTAGE</th>
                <th style={{ padding: '14px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {subjectWise.map((sub) => {
                const isSubEligible = sub.percentage >= 75;
                return (
                  <tr key={sub.subject_code} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '14px 20px', fontWeight: '800', color: 'var(--brand-l20)', fontSize: '13px' }}>
                      {sub.subject_code}
                    </td>
                    <td style={{ padding: '14px 20px', fontWeight: '700', color: 'var(--text-primary)', fontSize: '13.5px' }}>
                      {sub.subject_name}
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {sub.teacher_name || 'Department Faculty'}
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13.5px', color: 'var(--text-primary)', textAlign: 'center', fontWeight: '600' }}>
                      {sub.total}
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13.5px', color: '#22C55E', textAlign: 'center', fontWeight: '700' }}>
                      {sub.present}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: '800', fontSize: '14px', color: isSubEligible ? '#22C55E' : '#EF4444' }}>
                          {sub.percentage}%
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                      <span
                        style={{
                          backgroundColor: isSubEligible ? 'rgba(22, 163, 74, 0.15)' : 'rgba(220, 38, 38, 0.15)',
                          color: isSubEligible ? '#22C55E' : '#EF4444',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '800'
                        }}
                      >
                        {isSubEligible ? 'ELIGIBLE' : 'SHORTAGE'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Detailed Session Logs */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                Attendance Session Logs ({filteredRecords.length})
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '3px 0 0' }}>
                Complete individual session-by-session history for your register number
              </p>
            </div>

            {/* Filter by Subject */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={15} color="#64748B" />
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--text-primary)',
                  backgroundColor: 'var(--bg-card)',
                  outline: 'none'
                }}
              >
                <option value="ALL">All Subjects</option>
                {subjectWise.map((s) => (
                  <option key={s.subject_code} value={s.subject_code}>
                    {s.subject_code} - {s.subject_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13.5px' }}>
              No attendance records recorded for this filter.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '12px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>DATE</th>
                  <th style={{ padding: '12px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>COURSE</th>
                  <th style={{ padding: '12px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>FACULTY</th>
                  <th style={{ padding: '12px 20px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700', textAlign: 'center' }}>RECORDED STATUS</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '12px 20px', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {new Date(r.attendance_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '12px 20px', fontSize: '13px', color: '#2563EB', fontWeight: '700' }}>
                      {r.subject_code} • {r.subject_name}
                    </td>
                    <td style={{ padding: '12px 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {r.marked_by_teacher_name || 'Faculty Staff'}
                    </td>
                    <td style={{ padding: '12px 20px', textAlign: 'center' }}>
                      <span
                        style={{
                          backgroundColor: r.status === 'PRESENT' ? '#DCFCE7' : r.status === 'LATE' ? '#FEF3C7' : '#FEE2E2',
                          color: r.status === 'PRESENT' ? '#166534' : r.status === 'LATE' ? '#92400E' : '#991B1B',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '800',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        {r.status === 'PRESENT' ? <Check size={12} /> : <X size={12} />}
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. STAFF / ADMIN VIEW: Section Attendance
  // ==========================================
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Attendance System</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Record and review daily attendance logs and institutional attendance percentages
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setIsExportModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: '#F0FDF4',
              color: '#166534',
              borderColor: '#86EFAC',
              fontWeight: 600,
              padding: '9px 16px',
              borderRadius: 8,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'all 0.15s ease'
            }}
          >
            <FileSpreadsheet size={18} color="#16A34A" />
            <span>Attendance Reports & CSV Export</span>
          </button>
        </div>
      </div>

      <ErrorMessage message={error} />
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {/* Selector Controls */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '16px 20px', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Class</label>
            <select
              className="form-control"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                const first = sections.find((s) => s.class_id === e.target.value);
                if (first) setSelectedSection(first.id);
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.class_name}</option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Section</label>
            <select
              className="form-control"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
            >
              {sections
                .filter((s) => s.class_id === selectedClass)
                .map((s) => (
                  <option key={s.id} value={s.id}>{s.section_name}</option>
                ))}
            </select>
          </div>

          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Date</label>
            <input
              type="date"
              className="form-control"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          {scheduledSlots.length > 0 && (
            <div style={{ minWidth: 260 }}>
              <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>
                Scheduled Period & Subject
              </label>
              <select
                className="form-control"
                value={selectedSlotId}
                onChange={(e) => setSelectedSlotId(e.target.value)}
              >
                {scheduledSlots.map((slot) => (
                  <option key={slot.timetableEntryId} value={slot.timetableEntryId}>
                    P{slot.periodNumber} ({slot.timeDisplay}) • {slot.subjectCode} - {slot.subjectName} [{slot.sessionStatus}]
                  </option>
                ))}
              </select>
            </div>
          )}

          {canMark && (
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'flex-end', paddingTop: 18, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsSmsLogOpen(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <MessageSquare size={13} />
                <span>View Sent SMS Log</span>
              </button>
              {students.length > 0 && (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => setAll('PRESENT')}>
                    Mark All Present
                  </button>
                  <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={saving}>
                    <Save size={15} />
                    <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Academic Calendar Day Order Banner */}
      {calendarInfo && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            background: isRegularTimetableDay ? '#EFF6FF' : '#FEF2F2',
            borderColor: isRegularTimetableDay ? '#BFDBFE' : '#FECACA',
          }}
        >
          <div className="card-body" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 13, color: isRegularTimetableDay ? '#1E3A8A' : '#991B1B' }}>
              <strong>Calendar:</strong> {calendarInfo.date} ({calendarInfo.weekday}) •{' '}
              {calendarInfo.working_day_count ? `Working Day ${calendarInfo.working_day_count}` : 'Non-Working Day'} •{' '}
              <strong>Day Order: {calendarInfo.day_order || 'None'}</strong>
              {calendarInfo.activity ? ` • ${calendarInfo.activity}` : ''}
              {!isRegularTimetableDay && calendarReason ? ` — ${calendarReason}` : ''}
            </div>
            {canMark && scheduledSlots.find((s) => s.timetableEntryId === selectedSlotId)?.attendanceSessionId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCancelSelectedSession}
                disabled={saving}
              >
                Cancel Selected Session
              </button>
            )}
          </div>
        </div>
      )}

      {/* Attendance Roster Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            Student Roster ({students.length} students) • {selectedDate}
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading section roster..." />
          ) : students.length === 0 ? (
            <EmptyState
              title="No students in this section"
              description="Enroll students in this class and section to begin tracking daily attendance."
              icon={CalendarCheck}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Admission Number</th>
                  <th>Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const currentStatus = attendanceRecords[st.id] || 'PRESENT';
                  const isAbsent = currentStatus === 'ABSENT';
                  const activePhone = targetPhones[st.id] || st.parent_phone || st.father_phone || st.mother_phone || st.emergency_contact;
                  const sentInfo = smsSentStatus[st.id];

                  return (
                    <tr key={st.id} style={{ background: isAbsent ? '#fef2f2' : undefined }}>
                      <td><strong>{st.roll_number || '-'}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600, color: isAbsent ? '#991b1b' : 'inherit' }}>{st.full_name}</div>
                        {isAbsent && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            <span style={{ fontSize: 10, background: '#fee2e2', color: '#b91c1c', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                              ABSENT
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDispatchMessage(st.id, 'GENERAL_GATEWAY')}
                              disabled={dispatchingId === st.id}
                              style={{
                                border: '1px solid',
                                borderColor: sentInfo?.sent ? '#bbf7d0' : '#fed7aa',
                                background: sentInfo?.sent ? '#dcfce7' : '#ffedd5',
                                color: sentInfo?.sent ? '#166534' : '#c2410c',
                                padding: '2px 8px',
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <Send size={11} />
                              <span>
                                {dispatchingId === st.id
                                  ? 'Dispatching...'
                                  : sentInfo?.sent
                                  ? `Dispatched ✓ (${sentInfo.time})`
                                  : `Send Msg (${activePhone || 'No Phone'})`}
                              </span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td>{st.admission_number}</td>
                      <td>
                        {canMark ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'PRESENT' ? 'btn-primary' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'PRESENT')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <Check size={13} /> Present
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'ABSENT' ? 'btn-danger' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'ABSENT')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <X size={13} /> Absent
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'LATE' ? 'btn-teal' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'LATE')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <ClockIcon size={13} /> Late
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`badge ${
                              currentStatus === 'PRESENT'
                                ? 'badge-success'
                                : currentStatus === 'ABSENT'
                                ? 'badge-danger'
                                : 'badge-warning'
                            }`}
                          >
                            {currentStatus}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* Absentee Parent SMS Notification Center */}
          {(() => {
            const absentList = students.filter((s) => attendanceRecords[s.id] === 'ABSENT');
            if (absentList.length === 0) return null;

            return (
              <div
                style={{
                  margin: 16,
                  background: 'var(--status-warning-bg)',
                  border: '1px solid var(--status-warning-border)',
                  borderRadius: 10,
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: 'rgba(234, 88, 12, 0.2)',
                        color: 'var(--status-warning-text)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Send size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--status-warning-text)' }}>
                        Absentee Parent Message Dispatch ({absentList.length} Absent)
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        General Option: Click <strong>Send Msg</strong> to instantly dispatch message to any Android or iOS phone number.
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setIsSmsLogOpen(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'var(--bg-card)',
                        color: '#ea580c',
                        border: '1px solid #fdba74',
                        padding: '6px 14px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: 'var(--shadow-sm)',
                      }}
                    >
                      <MessageSquare size={13} color="#ea580c" />
                      <span>View Sent SMS Log</span>
                    </button>

                    {absentList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDispatchAllMessages(absentList)}
                        disabled={batchDispatching}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          padding: '6px 14px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: '0 1px 3px rgba(234, 88, 12, 0.3)',
                        }}
                      >
                        <Send size={13} />
                        <span>{batchDispatching ? 'Dispatching to All...' : `Dispatch Msg to All (${absentList.length})`}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {absentList.map((s) => {
                    const activePhone = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
                    const msgText = absentMessages[s.id] || buildDailyAbsentMessage(s, selectedDate);
                    const sentInfo = smsSentStatus[s.id];

                    return (
                      <div
                        key={s.id}
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderLeft: '4px solid #f97316',
                          borderRadius: 8,
                          padding: '12px 14px',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                          <div>
                            <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>{s.full_name}</strong>
                            <span style={{ fontSize: 11, color: '#64748b', marginLeft: 6 }}>({s.admission_number})</span>
                          </div>

                          {sentInfo?.sent ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: '#dcfce7',
                                color: '#166534',
                                padding: '2px 8px',
                                borderRadius: 12,
                                fontSize: 10,
                                fontWeight: 700,
                                border: '1px solid #bbf7d0',
                              }}
                            >
                              <CheckCircle2 size={11} />
                              <span>Dispatched to {sentInfo.phone} ({sentInfo.dispatchId ? `Ref: ${sentInfo.dispatchId}` : 'Gateway'}) at {sentInfo.time}</span>
                            </span>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: '#fee2e2',
                                color: '#991b1b',
                                padding: '2px 8px',
                                borderRadius: 12,
                                fontSize: 10,
                                fontWeight: 600,
                              }}
                            >
                              <AlertCircle size={11} />
                              <span>Ready to Dispatch</span>
                            </span>
                          )}
                        </div>

                        {/* Recipient Phone Selector */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>Recipient Phone:</span>
                          {s.father_phone && (
                            <button
                              type="button"
                              onClick={() => setTargetPhones((prev) => ({ ...prev, [s.id]: s.father_phone }))}
                              style={{
                                border: '1px solid',
                                borderColor: activePhone === s.father_phone ? '#3b82f6' : 'var(--border-color)',
                                background: activePhone === s.father_phone ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-card)',
                                color: activePhone === s.father_phone ? 'var(--brand-l20)' : 'var(--text-muted)',
                                borderRadius: 5,
                                padding: '2px 8px',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Father: {s.father_name || 'Father'} ({s.father_phone})
                            </button>
                          )}
                          {s.mother_phone && (
                            <button
                              type="button"
                              onClick={() => setTargetPhones((prev) => ({ ...prev, [s.id]: s.mother_phone }))}
                              style={{
                                border: '1px solid',
                                borderColor: activePhone === s.mother_phone ? '#ec4899' : 'var(--border-color)',
                                background: activePhone === s.mother_phone ? 'rgba(236, 72, 153, 0.15)' : 'var(--bg-card)',
                                color: activePhone === s.mother_phone ? '#EC4899' : 'var(--text-muted)',
                                borderRadius: 5,
                                padding: '2px 8px',
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Mother: {s.mother_name || 'Mother'} ({s.mother_phone})
                            </button>
                          )}
                          {s.emergency_contact &&
                            s.emergency_contact !== s.father_phone &&
                            s.emergency_contact !== s.mother_phone && (
                              <button
                                type="button"
                                onClick={() => setTargetPhones((prev) => ({ ...prev, [s.id]: s.emergency_contact }))}
                                style={{
                                  border: '1px solid',
                                  borderColor: activePhone === s.emergency_contact ? '#f97316' : 'var(--border-color)',
                                  background: activePhone === s.emergency_contact ? 'rgba(249, 115, 22, 0.15)' : 'var(--bg-card)',
                                  color: activePhone === s.emergency_contact ? '#F97316' : 'var(--text-muted)',
                                  borderRadius: 5,
                                  padding: '2px 8px',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Emergency ({s.emergency_contact})
                              </button>
                            )}
                        </div>

                        {/* Editable Message Box */}
                        <div style={{ marginBottom: 8 }}>
                          <label style={{ display: 'block', fontSize: 10, color: '#64748b', marginBottom: 3, fontWeight: 600 }}>
                            Message Body (Will be dispatched to parent):
                          </label>
                          <textarea
                            rows={2}
                            value={msgText}
                            onChange={(e) => setAbsentMessages((prev) => ({ ...prev, [s.id]: e.target.value }))}
                            style={{
                              width: '100%',
                              fontSize: 11,
                              padding: '6px 8px',
                              borderRadius: 6,
                              border: '1px solid #cbd5e1',
                              fontFamily: 'inherit',
                              resize: 'vertical',
                              lineHeight: 1.4,
                            }}
                          />
                        </div>

                        {/* Action Buttons: General Dispatch + WhatsApp + Device SMS + Copy */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            {/* General Option: Direct Server Dispatch */}
                            <button
                              type="button"
                              onClick={() => handleDispatchMessage(s.id, 'GENERAL_GATEWAY')}
                              disabled={dispatchingId === s.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                background: '#ea580c',
                                color: '#ffffff',
                                border: 'none',
                                padding: '6px 14px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 1px 2px rgba(234, 88, 12, 0.2)',
                              }}
                            >
                              <Send size={12} />
                              <span>{dispatchingId === s.id ? 'Dispatching...' : 'Send Msg (Dispatch)'}</span>
                            </button>

                            {/* WhatsApp Option: Universal for Android & iOS */}
                            <button
                              type="button"
                              onClick={() => handleDispatchMessage(s.id, 'WHATSAPP')}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: '#16a34a',
                                color: '#ffffff',
                                border: 'none',
                                padding: '6px 12px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <ExternalLink size={11} />
                              <span>WhatsApp (Android & iOS)</span>
                            </button>

                            {/* Device Messaging App Option */}
                            <button
                              type="button"
                              onClick={() => handleDispatchMessage(s.id, 'DEVICE_SMS')}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: 'var(--bg-card)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-color)',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <MessageSquare size={11} />
                              <span>Device SMS</span>
                            </button>

                            {/* Copy Text */}
                            <button
                              type="button"
                              onClick={() => copyMessageText(msgText, s.id)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: 'var(--bg-card)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-color)',
                                padding: '6px 10px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {copiedStudentId === s.id ? <Check size={11} color="#16a34a" /> : <Copy size={11} />}
                              <span>{copiedStudentId === s.id ? 'Copied!' : 'Copy Text'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Attendance History for Section */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <div className="card-title">Past Attendance Sessions for this Section</div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {sessions.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No previous attendance sessions recorded.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Recorded By</th>
                  <th>Total Marked</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((sess) => (
                  <tr key={sess.id}>
                    <td><strong>{new Date(sess.attendance_date).toLocaleDateString()}</strong></td>
                    <td>{sess.marked_by_teacher_name || 'Staff'}</td>
                    <td>{sess.total_records}</td>
                    <td><span className="badge badge-success">{sess.present_count} Present</span></td>
                    <td><span className="badge badge-danger">{sess.absent_count} Absent</span></td>
                    <td><span className="badge badge-warning">{sess.late_count} Late</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Sent SMS Dispatches History Modal */}
      <SentSmsLogModal isOpen={isSmsLogOpen} onClose={() => setIsSmsLogOpen(false)} />

      {/* Institutional Attendance Reports & CSV Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Institutional Attendance Reports & CSV Export"
        maxWidth={720}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Source: SKCT autonomous attendance registry
            </span>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsExportModalOpen(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDownloadAttendanceCSV}
                disabled={isExporting}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#16A34A', borderColor: '#16A34A' }}
              >
                <Download size={16} />
                <span>{isExporting ? 'Generating CSV...' : 'Download CSV Report'}</span>
              </button>
            </div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Step 1: Report Criteria */}
          <div>
            <label className="form-label" style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'block' }}>
              1. Select Report Criteria
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {/* Option 1: FULL */}
              <div
                onClick={() => setExportReportType('FULL')}
                style={{
                  padding: '14px 12px',
                  borderRadius: 10,
                  border: `2px solid ${exportReportType === 'FULL' ? 'var(--brand-l20)' : 'var(--border-color)'}`,
                  backgroundColor: exportReportType === 'FULL' ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <FileSpreadsheet size={18} color={exportReportType === 'FULL' ? 'var(--brand-l20)' : '#64748B'} />
                  <strong style={{ fontSize: 13, color: exportReportType === 'FULL' ? 'var(--brand-l20)' : 'var(--text-primary)' }}>
                    Full Roster
                  </strong>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                  Comprehensive student list with attendance %, conducted sessions, present, absent, and 75% exam eligibility.
                </p>
              </div>

              {/* Option 2: ABSENTEES */}
              <div
                onClick={() => setExportReportType('ABSENTEES')}
                style={{
                  padding: '14px 12px',
                  borderRadius: 10,
                  border: `2px solid ${exportReportType === 'ABSENTEES' ? '#EF4444' : 'var(--border-color)'}`,
                  backgroundColor: exportReportType === 'ABSENTEES' ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Users size={18} color={exportReportType === 'ABSENTEES' ? '#EF4444' : '#64748B'} />
                  <strong style={{ fontSize: 13, color: exportReportType === 'ABSENTEES' ? '#EF4444' : 'var(--text-primary)' }}>
                    Absentees Only
                  </strong>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                  Detailed log of all absent students, specific dates, period numbers, reasons, and parent phone contacts.
                </p>
              </div>

              {/* Option 3: SHORTAGE */}
              <div
                onClick={() => setExportReportType('SHORTAGE')}
                style={{
                  padding: '14px 12px',
                  borderRadius: 10,
                  border: `2px solid ${exportReportType === 'SHORTAGE' ? '#D97706' : 'var(--border-color)'}`,
                  backgroundColor: exportReportType === 'SHORTAGE' ? 'rgba(217, 119, 6, 0.15)' : 'var(--bg-card)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <TrendingDown size={18} color={exportReportType === 'SHORTAGE' ? '#D97706' : '#64748B'} />
                  <strong style={{ fontSize: 13, color: exportReportType === 'SHORTAGE' ? '#F59E0B' : 'var(--text-primary)' }}>
                    &lt; 75% Shortage
                  </strong>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                  Isolates students below 75% threshold with shortage deficit %, required sessions, and condonation / detention flags.
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Date Range */}
          <div>
            <label className="form-label" style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'block' }}>
              2. Date Range
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label className="form-label" style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>
                  From Date
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={exportStartDate}
                  onChange={(e) => setExportStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>
                  To Date
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={exportEndDate}
                  onChange={(e) => setExportEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Step 3: Class & Section Filter */}
          <div>
            <label className="form-label" style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, display: 'block' }}>
              3. Class & Section Selection
            </label>
            <select
              className="form-control"
              value={exportSectionId}
              onChange={(e) => setExportSectionId(e.target.value)}
            >
              <option value="ALL">All Classes & Sections (Entire Department)</option>
              {sections.map((s) => {
                const cls = classes.find((c) => c.id === s.class_id);
                return (
                  <option key={s.id} value={s.id}>
                    {cls?.class_name ? `${cls.class_name} - ${s.section_name}` : s.section_name}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Quick Direct Link Box */}
          <div style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 8,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Direct API / Browser CSV URL
              </div>
              <div style={{
                fontSize: 12,
                color: '#2563EB',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                maxWidth: 480
              }}>
                {getExportUrl()}
              </div>
            </div>
            <a
              href={getExportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
            >
              <ExternalLink size={13} />
              <span>Open in Tab</span>
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}
