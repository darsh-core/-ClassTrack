import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import SentSmsLogModal from '../components/attendance/SentSmsLogModal';
import {
  Plus,
  Trash2,
  Clock,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Users,
  Check,
  X,
  Clock3,
  Search,
  MessageSquare,
  Send,
  Phone,
  Copy,
  ExternalLink,
  BellRing
} from 'lucide-react';

export default function Timetable() {
  const { user, hasRole } = useAuth();
  const canEdit = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD']);
  const canMarkAttendance = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']);
  const isStudent = user?.role === 'STUDENT';
  const isTeacher = user?.role === 'TEACHER';

  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');

  // Mode: 'DATE' (Academic Calendar Day Order), 'MASTER' (Weekly Day Order Matrix), 'FACULTY' (Teacher Individual Timetable)
  const [viewMode, setViewMode] = useState(isTeacher ? 'FACULTY' : 'DATE');
  const [selectedDate, setSelectedDate] = useState('2026-12-01'); // Default to semester start W2
  const [selectedDayOrderTab, setSelectedDayOrderTab] = useState('I');

  const [timetable, setTimetable] = useState([]);
  const [calendarInfo, setCalendarInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Faculty Schedule State
  const [facultySchedules, setFacultySchedules] = useState([]);
  const [facultyWeeklyGrid, setFacultyWeeklyGrid] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [facultyMonthFilter, setFacultyMonthFilter] = useState('ALL');
  const [facultySearch, setFacultySearch] = useState('');
  const [facultySubTab, setFacultySubTab] = useState('WEEKLY'); // 'WEEKLY' | 'DATED'

  // Add Period Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    teacherAssignmentId: '',
    dayOfWeek: 1,
    dayOrder: 'I',
    periodNumber: 1,
    startTime: '08:15',
    endTime: '09:15',
    roomName: 'IT-LH-301',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Mark Attendance Modal State
  const [isMarkOpen, setIsMarkOpen] = useState(false);
  const [markPeriodInfo, setMarkPeriodInfo] = useState(null); // { period_number, subject_name, teacher_name }
  const [sectionStudents, setSectionStudents] = useState([]);
  const [markRecords, setMarkRecords] = useState({}); // studentId -> 'PRESENT' | 'ABSENT' | 'LATE'
  const [markLoading, setMarkLoading] = useState(false);
  const [markSubmitting, setMarkSubmitting] = useState(false);

  // Absentee Parent SMS Notification State
  const [absentMessages, setAbsentMessages] = useState({}); // studentId -> message
  const [targetPhones, setTargetPhones] = useState({}); // studentId -> phone
  const [smsSentStatus, setSmsSentStatus] = useState({}); // studentId -> { sent: boolean, phone: string, time: string, dispatchId: string, channel: string }
  const [copiedStudentId, setCopiedStudentId] = useState(null);
  const [dispatchingId, setDispatchingId] = useState(null);
  const [batchDispatching, setBatchDispatching] = useState(false);
  const [isSmsLogOpen, setIsSmsLogOpen] = useState(false);

  const dayOrders = [
    { order: 'I', dayNum: 1, name: 'Day Order I' },
    { order: 'II', dayNum: 2, name: 'Day Order II' },
    { order: 'III', dayNum: 3, name: 'Day Order III' },
    { order: 'IV', dayNum: 4, name: 'Day Order IV' },
    { order: 'V', dayNum: 5, name: 'Day Order V' },
  ];

  const quickDates = [
    { label: '01-Dec (W2 • Day V)', date: '2026-12-01' },
    { label: '02-Dec (W3 • Day I)', date: '2026-12-02' },
    { label: '03-Dec (W4 • Day II)', date: '2026-12-03' },
    { label: '04-Dec (W5 • Day III)', date: '2026-12-04' },
    { label: '05-Dec (W6 • Day IV)', date: '2026-12-05' },
    { label: 'Today (16-Nov • Day V)', date: '2026-11-16' },
  ];

  useEffect(() => {
    loadMetadata();
  }, []);

  useEffect(() => {
    if (viewMode === 'FACULTY') {
      loadFacultySchedule();
    } else if (selectedSection) {
      loadTimetable();
    }
  }, [selectedSection, viewMode, selectedDate, selectedDayOrderTab, selectedTeacherId]);

  async function loadMetadata() {
    try {
      const [secRes, teaRes, assRes] = await Promise.all([
        api.academics.getSections(),
        api.teachers.getAll(),
        api.teachers.getAssignments(),
      ]);
      if (secRes.sections?.length > 0) {
        setSections(secRes.sections);
        let defaultSec = null;
        if (user?.student?.section_id) {
          defaultSec = secRes.sections.find((s) => s.id === user.student.section_id);
        }
        if (!defaultSec && user?.teacher?.tutoredSectionId) {
          defaultSec = secRes.sections.find((s) => s.id === user.teacher.tutoredSectionId);
        }
        if (!defaultSec) {
          defaultSec = secRes.sections[0];
        }
        setSelectedSection(defaultSec.id);
      }
      if (teaRes.teachers?.length > 0) {
        setTeachers(teaRes.teachers);
        if (!selectedTeacherId) {
          const myT = teaRes.teachers.find(
            (t) => t.user_id === user?.id || t.email?.toLowerCase() === user?.email?.toLowerCase()
          );
          if (myT) setSelectedTeacherId(myT.id);
          else setSelectedTeacherId(teaRes.teachers[0].id);
        }
      }
      if (assRes.assignments?.length > 0) {
        setAssignments(assRes.assignments);
        setForm((f) => ({ ...f, teacherAssignmentId: assRes.assignments[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load timetable metadata.');
    }
  }

  async function loadFacultySchedule() {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (selectedTeacherId) params.teacherId = selectedTeacherId;
      const res = await api.timetable.getFacultySchedule(params);
      if (res.success) {
        setFacultySchedules(res.schedules || []);
        setFacultyWeeklyGrid(res.weeklyGrid || []);
        if (res.teacherId && !selectedTeacherId) {
          setSelectedTeacherId(res.teacherId);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load faculty schedule.');
    } finally {
      setLoading(false);
    }
  }

  async function loadTimetable() {
    if (!selectedSection) return;
    try {
      setLoading(true);
      setError('');

      const params = { sectionId: selectedSection };
      if (viewMode === 'DATE') {
        params.date = selectedDate;
      } else {
        params.dayOrder = selectedDayOrderTab;
      }

      const res = await api.timetable.get(params);
      if (res.success) {
        setTimetable(res.timetable || []);
        setCalendarInfo(res.calendarInfo || null);
      } else {
        setError(res.message || 'Failed to fetch timetable.');
      }
    } catch (err) {
      setError(err.message || 'Failed to load timetable entries.');
    } finally {
      setLoading(false);
    }
  }

  // Format date helper for human-readable SMS
  function formatPeriodDate(dateStr) {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    } catch (e) {}
    return dateStr;
  }

  // Generate standardized parent absent notification text
  function buildAbsenteeMessage(student, periodInfo, sectionObj, dateStr) {
    const studentName = student?.full_name || 'Student';
    const regNo = student?.admission_number ? `(${student.admission_number})` : '';
    const className = sectionObj?.class_name || student?.class_name || 'Class';
    const secName = sectionObj?.section_name || student?.section_name || '';
    const classLabel = `${className}${secName ? ' - ' + secName : ''}`;
    const periodNum = periodInfo?.period_number ? `Period ${periodInfo.period_number}` : 'Class Period';
    const subjectTitle = periodInfo?.subject_name ? `${periodInfo.subject_name}` : (periodInfo?.subject_code || 'the period');
    const formattedDate = formatPeriodDate(dateStr);

    return `Dear Parent, your ward ${studentName} ${regNo} of ${classLabel} has been marked ABSENT for ${periodNum} (${subjectTitle}) on ${formattedDate}. Please contact the department tutor if this is an error.`;
  }

  // Open default messaging app on device (Apple Messages / Google Messages / native SMS)
  function openDefaultMessagingApp(phoneNumber, message, studentId) {
    if (!phoneNumber) {
      alert('No phone number is available for this parent. Please check emergency contact or parent profile.');
      return false;
    }
    const cleanPhone = String(phoneNumber).replace(/[^0-9+]/g, '');
    const encodedBody = encodeURIComponent(message);

    // RFC 5724 compliant cross-platform sms URI:
    // macOS Messages, iOS Messages, Android Messages, Windows Phone Link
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

  // Copy text to clipboard helper
  function copyMessageText(text, studentId) {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedStudentId(studentId);
    setTimeout(() => setCopiedStudentId(null), 2500);
  }

  // Open Mark Attendance Modal
  async function openMarkAttendanceModal(entry) {
    setMarkPeriodInfo(entry);
    setIsMarkOpen(true);
    setMarkLoading(true);
    try {
      const targetSecId = entry?.section_id || selectedSection;
      const studRes = await api.students.getAll({ sectionId: targetSecId });
      const studs = studRes.students || [];
      setSectionStudents(studs);

      const targetSecObj = sections.find((sec) => sec.id === targetSecId);

      // Pre-fill records: if already marked, fetch session details or initialize
      const initialMap = {};
      const initialMsgs = {};
      const initialPhones = {};
      const initialSmsStatus = {};

      if (entry.attendance_session_id) {
        try {
          const sessDetails = await api.attendance.getSession(entry.attendance_session_id);
          sessDetails.records?.forEach((r) => {
            initialMap[r.student_id] = r.status;
            if (r.remarks && r.remarks.includes('SMS')) {
              initialSmsStatus[r.student_id] = {
                sent: true,
                time: 'Recorded',
                phone: r.remarks.match(/\((\+?[0-9]+)\)/)?.[1] || '',
              };
            }
          });
        } catch (e) {
          console.error('Failed to load prior attendance session details:', e);
        }
      }

      // Default unmarked students to PRESENT and prepare parent contacts
      studs.forEach((s) => {
        if (!initialMap[s.id]) initialMap[s.id] = 'PRESENT';
        initialPhones[s.id] = s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact || '';
        initialMsgs[s.id] = buildAbsenteeMessage(s, entry, targetSecObj, selectedDate);
      });

      setMarkRecords(initialMap);
      setAbsentMessages(initialMsgs);
      setTargetPhones(initialPhones);
      setSmsSentStatus(initialSmsStatus);
    } catch (err) {
      alert('Failed to load student list: ' + err.message);
    } finally {
      setMarkLoading(false);
    }
  }

  // Toggle individual student status
  function handleToggleStudentStatus(studentId, newStatus) {
    setMarkRecords((prev) => ({ ...prev, [studentId]: newStatus }));
    if (newStatus === 'ABSENT') {
      const student = sectionStudents.find((s) => s.id === studentId);
      const targetSecId = markPeriodInfo?.section_id || selectedSection;
      const targetSecObj = sections.find((sec) => sec.id === targetSecId);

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
            [studentId]: buildAbsenteeMessage(student, markPeriodInfo, targetSecObj, selectedDate),
          }));
        }
      }
    }
  }

  // Quick 1-click Mark All Status
  function setAllStatus(status) {
    const updated = {};
    const msgs = { ...absentMessages };
    const phones = { ...targetPhones };
    const targetSecId = markPeriodInfo?.section_id || selectedSection;
    const targetSecObj = sections.find((sec) => sec.id === targetSecId);

    sectionStudents.forEach((s) => {
      updated[s.id] = status;
      if (status === 'ABSENT') {
        if (!phones[s.id]) {
          phones[s.id] = s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact || '';
        }
        if (!msgs[s.id]) {
          msgs[s.id] = buildAbsenteeMessage(s, markPeriodInfo, targetSecObj, selectedDate);
        }
      }
    });

    setMarkRecords(updated);
    setTargetPhones(phones);
    setAbsentMessages(msgs);
  }

  // General Option: Send / Dispatch Message directly via Server Gateway
  async function handleDispatchMessage(studentId, customChannel = 'GENERAL_GATEWAY') {
    const student = sectionStudents.find((s) => s.id === studentId);
    const activePhone = targetPhones[studentId] || student?.parent_phone || student?.father_phone || student?.mother_phone || student?.emergency_contact;
    const targetSecId = markPeriodInfo?.section_id || selectedSection;
    const targetSecObj = sections.find((sec) => sec.id === targetSecId);
    const msgText = absentMessages[studentId] || buildAbsenteeMessage(student, markPeriodInfo, targetSecObj, selectedDate);

    if (!activePhone) {
      alert('No phone number is available for this parent. Please select or enter a contact number.');
      return;
    }

    try {
      setDispatchingId(studentId);
      const res = await api.timetable.dispatchSms({
        studentId,
        recipientPhone: activePhone,
        recipientName: student?.parent_name || student?.father_name || student?.mother_name || 'Parent',
        messageText: msgText,
        channel: customChannel,
        sessionId: markPeriodInfo?.attendance_session_id || null,
        periodNumber: markPeriodInfo?.period_number || null,
        attendanceDate: selectedDate,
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
      const targetSecId = markPeriodInfo?.section_id || selectedSection;
      const targetSecObj = sections.find((sec) => sec.id === targetSecId);

      const payload = absentList.map((s) => {
        const ph = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
        const msg = absentMessages[s.id] || buildAbsenteeMessage(s, markPeriodInfo, targetSecObj, selectedDate);
        return {
          studentId: s.id,
          recipientPhone: ph,
          recipientName: s.parent_name || s.father_name || s.mother_name || 'Parent',
          messageText: msg,
          channel: 'GENERAL_GATEWAY',
        };
      });

      const res = await api.timetable.dispatchBatchSms({
        messages: payload,
        sessionId: markPeriodInfo?.attendance_session_id || null,
        periodNumber: markPeriodInfo?.period_number || null,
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

  // Sequential dispatch to default messaging app for multiple absentees
  function handleSendAllAbsentSms(absentList) {
    if (!absentList || absentList.length === 0) return;
    const targetSecId = markPeriodInfo?.section_id || selectedSection;
    const targetSecObj = sections.find((sec) => sec.id === targetSecId);

    absentList.forEach((s, idx) => {
      const ph = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
      const msg = absentMessages[s.id] || buildAbsenteeMessage(s, markPeriodInfo, targetSecObj, selectedDate);
      setTimeout(() => {
        openDefaultMessagingApp(ph, msg, s.id);
      }, idx * 600);
    });
  }

  // Save Period Attendance
  async function handleSaveAttendance() {
    if (!markPeriodInfo) return;
    try {
      setMarkSubmitting(true);
      const targetSecId = markPeriodInfo?.section_id || selectedSection;
      const recordsArray = sectionStudents.map((s) => {
        const status = markRecords[s.id] || 'PRESENT';
        let remarks = null;
        if (status === 'ABSENT') {
          const sentInfo = smsSentStatus[s.id];
          const ph = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
          remarks = sentInfo?.sent
            ? `ABSENT - SMS launched to parent (${sentInfo.phone || ph}) at ${sentInfo.time}`
            : `ABSENT - Parent phone: ${ph || 'Not available'}`;
        } else if (status === 'LATE') {
          remarks = 'LATE arrival';
        }
        return {
          studentId: s.id,
          status,
          remarks,
        };
      });

      const res = await api.timetable.markPeriod({
        sectionId: targetSecId,
        date: selectedDate,
        periodNumber: markPeriodInfo.period_number,
        records: recordsArray,
      });

      if (res.success) {
        const absCount = sectionStudents.filter((s) => markRecords[s.id] === 'ABSENT').length;
        setSuccessMsg(
          `Attendance marked for Period ${markPeriodInfo.period_number}! (${res.session?.presentCount || 0} Present${
            absCount > 0 ? `, ${absCount} Absent with SMS parent notification recorded` : ''
          })`
        );
        setIsMarkOpen(false);
        loadTimetable();
        setTimeout(() => setSuccessMsg(''), 5000);
      }
    } catch (err) {
      alert('Failed to save attendance: ' + err.message);
    } finally {
      setMarkSubmitting(false);
    }
  }

  async function handleCreateEntry(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.timetable.create({
        ...form,
        dayOfWeek: parseInt(form.dayOfWeek, 10),
        periodNumber: parseInt(form.periodNumber, 10),
        startTime: form.startTime + ':00',
        endTime: form.endTime + ':00',
      });
      if (res.success) {
        setIsAddOpen(false);
        loadTimetable();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save timetable period.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this timetable entry?')) return;
    try {
      await api.timetable.delete(id);
      loadTimetable();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Academic Timetable & Day Order Schedule</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Synchronized with the Academic Calendar Day Order (I – V) and live period-wise attendance marking
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setIsSmsLogOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}
          >
            <MessageSquare size={15} color="#ea580c" />
            <span>View Sent SMS Log</span>
          </button>
          {canEdit && (
            <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>
              <Plus size={16} />
              <span>Add Period Entry</span>
            </button>
          )}
        </div>
      </div>

      <ErrorMessage message={error} />
      {successMsg && (
        <div style={{ padding: '12px 16px', background: '#dcfce7', color: '#166534', borderRadius: 8, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13 }}>
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Control Bar: Section Selection & Mode Switcher */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '14px 20px', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
          {viewMode === 'FACULTY' ? (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Faculty Member:</span>
              {canEdit || user?.role === 'HOD' ? (
                <select
                  className="form-control"
                  style={{ minWidth: 260, fontWeight: '700' }}
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name} ({t.email})
                    </option>
                  ))}
                </select>
              ) : (
                <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '6px 14px', borderRadius: '8px' }}>
                  {teachers.find((t) => t.id === selectedTeacherId)?.full_name || user?.fullName} ({teachers.find((t) => t.id === selectedTeacherId)?.email || user?.email})
                </span>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Select Section:</span>
              <select
                className="form-control"
                style={{ minWidth: 220 }}
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.class_name} • {s.section_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* View Mode Toggle Buttons */}
          <div style={{ display: 'flex', gap: 6, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: 4, borderRadius: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setViewMode('FACULTY')}
              style={{
                border: 'none',
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'FACULTY' ? 'var(--bg-card)' : 'transparent',
                color: viewMode === 'FACULTY' ? 'var(--brand-blue)' : 'var(--text-muted)',
                boxShadow: viewMode === 'FACULTY' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Users size={14} />
              <span>Faculty Individual Timetable</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('DATE')}
              style={{
                border: 'none',
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'DATE' ? 'var(--bg-card)' : 'transparent',
                color: viewMode === 'DATE' ? 'var(--brand-blue)' : 'var(--text-muted)',
                boxShadow: viewMode === 'DATE' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Calendar size={14} />
              <span>Calendar Day Order & Attendance</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('MASTER')}
              style={{
                border: 'none',
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                background: viewMode === 'MASTER' ? 'var(--bg-card)' : 'transparent',
                color: viewMode === 'MASTER' ? 'var(--brand-blue)' : 'var(--text-muted)',
                boxShadow: viewMode === 'MASTER' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Clock size={14} />
              <span>Section Master Grid (I – V)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode A: Daily Schedule by Academic Calendar */}
      {viewMode === 'DATE' && (
        <div style={{ marginBottom: 24 }}>
          {/* Calendar Date Selector Bar */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-body" style={{ padding: '14px 20px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Calendar size={16} color="var(--brand-blue)" />
                  <span style={{ fontSize: 13, fontWeight: 700 }}>Choose Calendar Date:</span>
                  <input
                    type="date"
                    className="form-control"
                    style={{ width: 160 }}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>

                {/* Quick Date Presets */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {quickDates.map((qd) => (
                    <button
                      key={qd.date}
                      type="button"
                      onClick={() => setSelectedDate(qd.date)}
                      style={{
                        border: selectedDate === qd.date ? '1.5px solid var(--brand-d20)' : '1px solid var(--border-color)',
                        background: selectedDate === qd.date ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                        color: selectedDate === qd.date ? 'var(--brand-l20)' : 'var(--text-secondary)',
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {qd.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Day Order Info Banner */}
              {calendarInfo && (
                <div
                  style={{
                    marginTop: 14,
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: calendarInfo.is_working_day ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)' : 'var(--bg-subtle)',
                    color: calendarInfo.is_working_day ? '#ffffff' : 'var(--text-secondary)',
                    border: calendarInfo.is_working_day ? 'none' : '1px solid var(--border-color)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ background: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 8 }}>
                      <CalendarCheck size={20} color={calendarInfo.is_working_day ? '#ffffff' : 'var(--brand-l20)'} />
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>
                        {selectedDate} ({calendarInfo.day_name})
                        {calendarInfo.working_day_count ? ` • Working Day ${calendarInfo.working_day_count}` : ''}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.9 }}>
                        {calendarInfo.is_working_day
                          ? `Assigned Day Order: ${calendarInfo.day_order} • 5 Periods Scheduled`
                          : (calendarInfo.activity || 'Holiday / Non-instructional day')}
                      </div>
                    </div>
                  </div>

                  {calendarInfo.is_working_day && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, background: '#10b981', color: '#ffffff', padding: '4px 10px', borderRadius: 20, fontWeight: 700 }}>
                        Day Order {calendarInfo.day_order}
                      </span>
                      <span style={{ fontSize: 11, background: 'rgba(255,255,255,0.2)', color: '#ffffff', padding: '4px 10px', borderRadius: 20, fontWeight: 600 }}>
                        Even Semester 2026–2027
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Periods List for Selected Date & Day Order */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">
                {calendarInfo?.day_order ? `Scheduled Periods for Day Order ${calendarInfo.day_order}` : 'Daily Schedule'}
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {timetable.length} periods • Punctuality & attendance tracking
              </span>
            </div>

            <div className="card-body">
              {loading ? (
                <LoadingSpinner message="Resolving day order timetable & attendance..." />
              ) : timetable.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  <AlertCircle size={32} style={{ margin: '0 auto 10px', color: '#94a3b8' }} />
                  <p style={{ fontWeight: 600 }}>No periods scheduled for this day.</p>
                  <p style={{ fontSize: 12 }}>{calendarInfo?.activity || 'Check academic calendar holiday schedule.'}</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {timetable.map((entry) => {
                    const isMarked = entry.is_marked;
                    const present = parseInt(entry.present_count || 0, 10);
                    const absent = parseInt(entry.absent_count || 0, 10);
                    const late = parseInt(entry.late_count || 0, 10);
                    const total = parseInt(entry.total_marked || 0, 10);
                    const pct = total > 0 ? Math.round((present / total) * 100) : 0;

                    return (
                      <div
                        key={entry.id}
                        style={{
                          border: isMarked ? '1px solid rgba(22, 163, 74, 0.3)' : '1px solid var(--border-color)',
                          borderRadius: 8,
                          background: isMarked ? 'rgba(22, 163, 74, 0.12)' : 'var(--bg-card)',
                          padding: '14px 18px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 14,
                        }}
                      >
                        {/* Period & Time */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 200 }}>
                          <div
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 8,
                              background: isMarked ? '#16a34a' : 'var(--brand-d20)',
                              color: '#ffffff',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                            }}
                          >
                            <span style={{ fontSize: 10, textTransform: 'uppercase' }}>Period</span>
                            <span style={{ fontSize: 16, lineHeight: '16px' }}>{entry.period_number}</span>
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                              <Clock size={12} />
                              <span>{entry.start_time?.slice(0, 5)} – {entry.end_time?.slice(0, 5)}</span>
                            </div>
                            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                              {entry.subject_name}
                            </div>
                            <span style={{ fontSize: 11, color: 'var(--brand-l20)', fontWeight: 600 }}>
                              {entry.subject_code} • {entry.room_name}
                            </span>
                          </div>
                        </div>

                        {/* Faculty Info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                            {entry.teacher_name?.charAt(0) || 'T'}
                          </div>
                          <div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Faculty In-charge</div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{entry.teacher_name}</div>
                          </div>
                        </div>

                        {/* Attendance Status & Metrics */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          {isMarked ? (
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: 11, background: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', padding: '3px 8px', borderRadius: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <CheckCircle2 size={12} />
                                Marked ({pct}%)
                              </span>
                              <div style={{ fontSize: 11, color: '#4ADE80', marginTop: 3 }}>
                                <strong>{present}</strong> Pres • <strong>{absent}</strong> Abs • <strong>{late}</strong> Late
                              </div>
                            </div>
                          ) : (
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: 11, background: 'var(--bg-subtle)', color: 'var(--text-muted)', padding: '3px 8px', borderRadius: 12, fontWeight: 600 }}>
                                Pending
                              </span>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                                Not marked yet
                              </div>
                            </div>
                          )}

                          {/* Action Button: Staff only */}
                          {canMarkAttendance ? (
                            <button
                              type="button"
                              className={`btn btn-sm ${isMarked ? 'btn-secondary' : 'btn-primary'}`}
                              onClick={() => openMarkAttendanceModal(entry)}
                              style={{ minWidth: 120 }}
                            >
                              <CalendarCheck size={14} />
                              <span>{isMarked ? 'Edit Attendance' : 'Mark Attendance'}</span>
                            </button>
                          ) : (
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '700',
                                backgroundColor: isMarked ? 'rgba(22, 163, 74, 0.15)' : 'var(--bg-subtle)',
                                color: isMarked ? '#22C55E' : 'var(--text-muted)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <CheckCircle2 size={12} />
                              {isMarked ? 'Conducted' : 'Scheduled'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mode B: Weekly Day Order Master Grid (I – V) */}
      {viewMode === 'MASTER' && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title">Day Order Master Grid</div>
            {/* Tabs for Day Order I - V */}
            <div style={{ display: 'flex', gap: 6 }}>
              {dayOrders.map((d) => (
                <button
                  key={d.order}
                  type="button"
                  onClick={() => setSelectedDayOrderTab(d.order)}
                  style={{
                    border: 'none',
                    padding: '6px 14px',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: selectedDayOrderTab === d.order ? 'var(--brand-d20)' : 'var(--bg-subtle)',
                    color: selectedDayOrderTab === d.order ? '#ffffff' : 'var(--text-muted)',
                  }}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          <div className="card-body">
            {loading ? (
              <LoadingSpinner message="Loading day order schedule..." />
            ) : timetable.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                No periods assigned for Day Order {selectedDayOrderTab}.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                {timetable.map((e) => (
                  <div
                    key={e.id}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 8,
                      background: 'var(--bg-card)',
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, background: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                        Period {e.period_number}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                        {e.start_time?.slice(0, 5)} - {e.end_time?.slice(0, 5)}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-teal)' }}>
                      {e.subject_name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--brand-blue)', fontWeight: 600, marginTop: 2 }}>
                      {e.subject_code} • {e.room_name}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{e.teacher_name}</span>
                      {canEdit && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(e.id)}
                          style={{ padding: '2px 6px' }}
                          title="Delete period"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode C: Faculty Individual Timetable & Dated Schedule */}
      {viewMode === 'FACULTY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Faculty Header Profile Card */}
          {(() => {
            const currentTeacher = teachers.find((t) => t.id === selectedTeacherId);
            const teacherName = currentTeacher?.full_name || user?.fullName || 'Faculty Member';
            const teacherEmail = currentTeacher?.email || user?.email || '';
            const sectionsTaught = Array.from(new Set((facultyWeeklyGrid || []).filter(Boolean).map((s) => s.section_name).filter(Boolean))).join(', ') || '—';
            const subjectsTaught = Array.from(new Set((facultyWeeklyGrid || []).filter(Boolean).map((s) => `${s.subject_code || ''} - ${s.subject_name || ''}`).filter((str) => str.trim() !== '-'))).join(' • ');

            // Filter dated schedules by month and search
            const filteredDated = (facultySchedules || []).filter((s) => {
              if (!s) return false;
              const dateStr = String(s.schedule_date || '');
              if (facultyMonthFilter !== 'ALL') {
                if (!dateStr.startsWith(facultyMonthFilter)) return false;
              }
              if (facultySearch && facultySearch.trim()) {
                const q = facultySearch.toLowerCase();
                const dStr = dateStr.toLowerCase();
                const wd = String(s.weekday || '').toLowerCase();
                const wdc = String(s.working_day_code || '').toLowerCase();
                const doStr = String(s.day_order || '').toLowerCase();
                const sc = String(s.subject_code || '').toLowerCase();
                const sn = String(s.subject_name || '').toLowerCase();
                const sec = String(s.section_name || '').toLowerCase();
                return (
                  dStr.includes(q) ||
                  wd.includes(q) ||
                  wdc.includes(q) ||
                  doStr.includes(q) ||
                  sc.includes(q) ||
                  sn.includes(q) ||
                  sec.includes(q)
                );
              }
              return true;
            });

            return (
              <div>
                {/* Profile Overview Card */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '16px',
                    border: '1px solid var(--border-color)',
                    padding: '24px 28px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                    marginBottom: '20px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '16px',
                          backgroundColor: '#1E3A8A',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '20px',
                          boxShadow: '0 4px 12px rgba(30,58,138,0.25)'
                        }}
                      >
                        {(teacherName || 'Faculty')
                          .split(' ')
                          .filter((p) => p && !['Mr', 'Ms', 'Ms.', 'Dr', 'Dr.'].includes(p))
                          .map((p) => p[0] || '')
                          .slice(0, 2)
                          .join('')
                          .toUpperCase() || 'FC'}
                      </div>
                      <div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800', marginBottom: '4px' }}>
                          SKCT INDIVIDUAL FACULTY ALLOCATION
                        </div>
                        <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                          {teacherName}
                        </h2>
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {teacherEmail} • {sectionsTaught}
                        </div>
                      </div>
                    </div>

                    {/* Stats Badges */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '10px 16px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: '800', color: '#2563EB' }}>
                          {facultyWeeklyGrid.length}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>Weekly Class Slots</div>
                      </div>
                      <div style={{ backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '10px 16px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: '800', color: '#16A34A' }}>
                          {facultySchedules.length}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>Semester Classes (W1–W85)</div>
                      </div>
                    </div>
                  </div>

                  {/* Subjects Handled Banner */}
                  <div style={{ marginTop: '16px', padding: '10px 14px', borderRadius: '10px', backgroundColor: 'rgba(0, 106, 204, 0.12)', border: '1px solid rgba(0, 106, 204, 0.25)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--brand-l20)' }}>
                    <Sparkles size={15} />
                    <span><strong>Handled Courses:</strong> {subjectsTaught || 'Assigned Semester V Courses'}</span>
                  </div>
                </div>

                {/* Sub-Tab Navigation: Weekly vs Dated */}
                <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', marginBottom: '20px', gap: '20px' }}>
                  <button
                    type="button"
                    onClick={() => setFacultySubTab('WEEKLY')}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: facultySubTab === 'WEEKLY' ? '3px solid var(--brand-d20)' : '3px solid transparent',
                      padding: '10px 4px',
                      fontSize: '14px',
                      fontWeight: facultySubTab === 'WEEKLY' ? '800' : '600',
                      color: facultySubTab === 'WEEKLY' ? 'var(--brand-l20)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '-2px'
                    }}
                  >
                    <Clock size={16} />
                    <span>Weekly Day-Order View (I – V)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFacultySubTab('DATED')}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: facultySubTab === 'DATED' ? '3px solid var(--brand-d20)' : '3px solid transparent',
                      padding: '10px 4px',
                      fontSize: '14px',
                      fontWeight: facultySubTab === 'DATED' ? '800' : '600',
                      color: facultySubTab === 'DATED' ? 'var(--brand-l20)' : 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '-2px'
                    }}
                  >
                    <Calendar size={16} />
                    <span>Dated Class Calendar (Dec 2026 – Apr 2027)</span>
                    <span style={{ fontSize: '11px', fontWeight: '800', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', padding: '1px 8px', borderRadius: '10px' }}>
                      {facultySchedules.length}
                    </span>
                  </button>
                </div>

                {/* Sub-View 1: Weekly Day Order Matrix (Day Orders I - V) */}
                {facultySubTab === 'WEEKLY' && (
                  <div>
                    {loading ? (
                      <LoadingSpinner message="Loading weekly faculty matrix..." />
                    ) : facultyWeeklyGrid.length === 0 ? (
                      <div style={{ padding: '40px', textAlign: 'center', backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                        No weekly periods mapped for this faculty member.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        {['I', 'II', 'III', 'IV', 'V'].map((doRoman) => {
                          const periodsForDo = facultyWeeklyGrid.filter((s) => s.day_order === doRoman);
                          return (
                            <div
                              key={doRoman}
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderRadius: '14px',
                                border: '1px solid var(--border-color)',
                                overflow: 'hidden',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                              }}
                            >
                              <div
                                style={{
                                  backgroundColor: periodsForDo.length > 0 ? '#1E3A8A' : 'var(--bg-subtle)',
                                  color: '#FFFFFF',
                                  padding: '12px 16px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center'
                                }}
                              >
                                <span style={{ fontWeight: '800', fontSize: '14px' }}>Day Order {doRoman}</span>
                                <span style={{ fontSize: '11px', fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '4px' }}>
                                  {periodsForDo.length} {periodsForDo.length === 1 ? 'Period' : 'Periods'}
                                </span>
                              </div>

                              <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {periodsForDo.length === 0 ? (
                                  <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                                    No scheduled classes
                                  </div>
                                ) : (
                                  periodsForDo.map((p, idx) => (
                                    <div
                                      key={idx}
                                      style={{
                                        backgroundColor: 'var(--bg-subtle)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '10px',
                                        padding: '12px 14px'
                                      }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '2px 8px', borderRadius: '4px' }}>
                                          Period {p.period_roman}
                                        </span>
                                        <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-primary)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '2px 8px', borderRadius: '4px' }}>
                                          {p.section_name}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', lineHeight: '18px' }}>
                                        {p.subject_name}
                                      </div>
                                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span>{p.time_display}</span>
                                        <strong style={{ color: 'var(--text-primary)' }}>{p.room_name}</strong>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-View 2: Dated Semester Schedule Table */}
                {facultySubTab === 'DATED' && (
                  <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '20px 24px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                    {/* Filters & Search */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                      {/* Month Filter Pills */}
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {[
                          { label: `All Months (${facultySchedules.length})`, val: 'ALL' },
                          { label: 'Dec 2026', val: '2026-12' },
                          { label: 'Jan 2027', val: '2027-01' },
                          { label: 'Feb 2027', val: '2027-02' },
                          { label: 'Mar 2027', val: '2027-03' },
                        ].map((m) => (
                          <button
                            key={m.val}
                            type="button"
                            onClick={() => setFacultyMonthFilter(m.val)}
                            style={{
                              padding: '5px 12px',
                              borderRadius: '8px',
                              border: facultyMonthFilter === m.val ? '1.5px solid var(--brand-d20)' : '1px solid var(--border-color)',
                              backgroundColor: facultyMonthFilter === m.val ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                              color: facultyMonthFilter === m.val ? 'var(--brand-l20)' : 'var(--text-secondary)',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>

                      {/* Search box */}
                      <div style={{ position: 'relative', width: '260px' }}>
                        <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                        <input
                          type="text"
                          placeholder="Search date, period, course..."
                          value={facultySearch}
                          onChange={(e) => setFacultySearch(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '7px 12px 7px 32px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                            fontSize: '12.5px',
                            outline: 'none'
                          }}
                        />
                      </div>
                    </div>

                    {/* Table */}
                    {loading ? (
                      <LoadingSpinner message="Loading dated schedule occurrences..." />
                    ) : filteredDated.length === 0 ? (
                      <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No matching scheduled classes found for this criteria.
                      </div>
                    ) : (
                      <div style={{ maxHeight: '520px', overflowY: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                          <thead>
                            <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: '800' }}>
                              <th style={{ padding: '10px 12px' }}>#</th>
                              <th style={{ padding: '10px 12px' }}>DATE</th>
                              <th style={{ padding: '10px 12px' }}>DAY</th>
                              <th style={{ padding: '10px 12px' }}>WORKING DAY</th>
                              <th style={{ padding: '10px 12px' }}>DAY ORDER</th>
                              <th style={{ padding: '10px 12px' }}>PERIOD & TIME</th>
                              <th style={{ padding: '10px 12px' }}>SECTION</th>
                              <th style={{ padding: '10px 12px' }}>COURSE</th>
                              <th style={{ padding: '10px 12px' }}>ROOM</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredDated.map((s, idx) => (
                              <tr
                                key={s.id || idx}
                                style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)' }}
                              >
                                <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontWeight: '600' }}>{idx + 1}</td>
                                <td style={{ padding: '10px 12px', fontWeight: '800', color: 'var(--text-primary)' }}>{s.schedule_date}</td>
                                <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: '600' }}>{s.weekday}</td>
                                <td style={{ padding: '10px 12px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                                    {s.working_day_code}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 12px', fontWeight: '700', color: 'var(--text-primary)' }}>Day Order {s.day_order}</td>
                                <td style={{ padding: '10px 12px' }}>
                                  <span style={{ fontWeight: '800', color: 'var(--brand-l20)' }}>Period {s.period_roman}</span>
                                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{s.time_display}</div>
                                </td>
                                <td style={{ padding: '10px 12px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#22C55E', backgroundColor: 'rgba(22, 163, 74, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                                    {s.section_name}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 12px' }}>
                                  <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{s.subject_name}</div>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.subject_code}</div>
                                </td>
                                <td style={{ padding: '10px 12px', fontWeight: '700', color: 'var(--text-secondary)' }}>{s.room_name}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Mark Period Attendance Modal */}
      <Modal
        isOpen={isMarkOpen}
        onClose={() => setIsMarkOpen(false)}
        maxWidth={780}
        title={`Mark Attendance - Period ${markPeriodInfo?.period_number} (${markPeriodInfo?.subject_code || ''})`}
      >
        {(() => {
          const targetSecId = markPeriodInfo?.section_id || selectedSection;
          const targetSecObj = sections.find((sec) => sec.id === targetSecId);
          const absentStudents = sectionStudents.filter((s) => markRecords[s.id] === 'ABSENT');
          const presentStudents = sectionStudents.filter((s) => markRecords[s.id] === 'PRESENT');
          const lateStudents = sectionStudents.filter((s) => markRecords[s.id] === 'LATE');

          return (
            <div>
              {/* Header Info */}
              <div style={{ background: 'var(--bg-subtle)', padding: '12px 16px', borderRadius: 10, border: '1px solid var(--border-color)', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {markPeriodInfo?.subject_name} ({markPeriodInfo?.subject_code})
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      Class: <strong>{targetSecObj ? `${targetSecObj.class_name} - ${targetSecObj.section_name}` : 'Current Section'}</strong> • Date: <strong>{formatPeriodDate(selectedDate)}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
                      Period {markPeriodInfo?.period_number} ({markPeriodInfo?.start_time?.slice(0, 5)} – {markPeriodInfo?.end_time?.slice(0, 5)}) • Room: {markPeriodInfo?.room_name || 'Classroom'} • Faculty: <strong>{markPeriodInfo?.teacher_name}</strong>
                    </div>
                  </div>

                  {/* Quick Attendance Counters */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, background: 'var(--bg-card)', color: 'var(--text-secondary)', padding: '3px 8px', borderRadius: 6, fontWeight: 600 }}>
                      Total: {sectionStudents.length}
                    </span>
                    <span style={{ fontSize: 11, background: '#dcfce7', color: '#166534', padding: '3px 8px', borderRadius: 6, fontWeight: 700 }}>
                      {presentStudents.length} Present
                    </span>
                    <span style={{ fontSize: 11, background: absentStudents.length > 0 ? '#fee2e2' : 'var(--bg-card)', color: absentStudents.length > 0 ? '#991b1b' : 'var(--text-muted)', padding: '3px 8px', borderRadius: 6, fontWeight: 700 }}>
                      {absentStudents.length} Absent
                    </span>
                    {lateStudents.length > 0 && (
                      <span style={{ fontSize: 11, background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: 6, fontWeight: 700 }}>
                        {lateStudents.length} Late
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Select Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Student Attendance Roster ({sectionStudents.length}):
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setAllStatus('PRESENT')}
                    style={{ fontSize: 11, padding: '4px 10px' }}
                  >
                    Mark All Present
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setAllStatus('ABSENT')}
                    style={{ fontSize: 11, padding: '4px 10px', color: '#dc2626', borderColor: '#fca5a5' }}
                  >
                    Mark All Absent
                  </button>
                </div>
              </div>

              {/* Students Roster List */}
              {markLoading ? (
                <LoadingSpinner message="Loading student list..." />
              ) : (
                <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 8, padding: 8, background: 'var(--bg-card)' }}>
                  {sectionStudents.map((s, idx) => {
                    const currentStatus = markRecords[s.id] || 'PRESENT';
                    const isAbsent = currentStatus === 'ABSENT';
                    const activePhone = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
                    const sentInfo = smsSentStatus[s.id];

                    return (
                      <div
                        key={s.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderBottom: idx === sectionStudents.length - 1 ? 'none' : '1px solid var(--border-color)',
                          background: isAbsent ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-card)',
                          borderRadius: 6,
                          marginBottom: 2,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                              {s.admission_number}
                            </span>
                            <strong style={{ fontSize: 13, color: isAbsent ? '#ef4444' : 'var(--text-primary)' }}>
                              {s.full_name}
                            </strong>
                          </div>

                          {/* Quick Parent Phone & Dispatch Button when Absent */}
                          {isAbsent && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                              <span style={{ fontSize: 10, background: '#fee2e2', color: '#b91c1c', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                                ABSENT
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDispatchMessage(s.id, 'GENERAL_GATEWAY')}
                                disabled={dispatchingId === s.id}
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
                                  {dispatchingId === s.id
                                    ? 'Dispatching...'
                                    : sentInfo?.sent
                                    ? `Dispatched ✓ (${sentInfo.time})`
                                    : `Send Msg (${activePhone || 'No Phone'})`}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Status Toggle Buttons */}
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            onClick={() => handleToggleStudentStatus(s.id, 'PRESENT')}
                            style={{
                              border: 'none',
                              padding: '4px 10px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: currentStatus === 'PRESENT' ? '#16a34a' : 'var(--bg-subtle)',
                              color: currentStatus === 'PRESENT' ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStudentStatus(s.id, 'ABSENT')}
                            style={{
                              border: 'none',
                              padding: '4px 10px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: currentStatus === 'ABSENT' ? '#dc2626' : 'var(--bg-subtle)',
                              color: currentStatus === 'ABSENT' ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStudentStatus(s.id, 'LATE')}
                            style={{
                              border: 'none',
                              padding: '4px 10px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: currentStatus === 'LATE' ? '#d97706' : 'var(--bg-subtle)',
                              color: currentStatus === 'LATE' ? '#ffffff' : 'var(--text-muted)',
                            }}
                          >
                            Late
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Absentee Parent SMS Notification Center */}
              {absentStudents.length > 0 && (
                <div
                  style={{
                    marginTop: 16,
                    background: 'var(--bg-card)',
                    border: '1px solid rgba(249, 115, 22, 0.3)',
                    borderRadius: 10,
                    padding: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: 'rgba(249, 115, 22, 0.15)',
                          color: '#f97316',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Send size={16} />
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                          Absentee Parent Message Dispatch ({absentStudents.length} Absent)
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          General Option: Click <strong>Send Msg</strong> to instantly dispatch to any Android or iOS phone number.
                        </div>
                      </div>
                    </div>

                    {/* Dispatch & View Log Buttons */}
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setIsSmsLogOpen(true)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: 'var(--bg-subtle)',
                          color: '#ea580c',
                          border: '1px solid #fdba74',
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <MessageSquare size={12} color="#ea580c" />
                        <span>View Sent SMS Log</span>
                      </button>

                      {absentStudents.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDispatchAllMessages(absentStudents)}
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
                          <span>{batchDispatching ? 'Dispatching to All...' : `Dispatch Msg to All (${absentStudents.length})`}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List of Absent Students with Editable Messages and One-Click Dispatch Buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
                    {absentStudents.map((s) => {
                      const activePhone = targetPhones[s.id] || s.parent_phone || s.father_phone || s.mother_phone || s.emergency_contact;
                      const msgText = absentMessages[s.id] || buildAbsenteeMessage(s, markPeriodInfo, targetSecObj, selectedDate);
                      const sentInfo = smsSentStatus[s.id];

                      return (
                        <div
                          key={s.id}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderLeft: '4px solid #f97316',
                            borderRadius: 8,
                            padding: '12px 14px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                          }}
                        >
                          {/* Student Header & Status */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                            <div>
                              <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>{s.full_name}</strong>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>({s.admission_number})</span>
                            </div>

                            {/* Sent Status Badge */}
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

                          {/* Recipient Contact Selector */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>Recipient Phone:</span>
                            {s.father_phone && (
                              <button
                                type="button"
                                onClick={() => setTargetPhones((prev) => ({ ...prev, [s.id]: s.father_phone }))}
                                style={{
                                  border: '1px solid',
                                  borderColor: activePhone === s.father_phone ? '#3b82f6' : 'var(--border-color)',
                                  background: activePhone === s.father_phone ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                                  color: activePhone === s.father_phone ? 'var(--brand-l20)' : 'var(--text-secondary)',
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
                                  color: activePhone === s.mother_phone ? '#f472b6' : 'var(--text-secondary)',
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
                                    color: activePhone === s.emergency_contact ? '#fb923c' : 'var(--text-secondary)',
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

                          {/* Editable Message Body */}
                          <div style={{ marginBottom: 8 }}>
                            <label style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)', marginBottom: 3, fontWeight: 600 }}>
                              Message Content (Pre-filled with student, period, and class details):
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
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--text-primary)',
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
              )}

              {/* Modal Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsMarkOpen(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={markSubmitting}
                  onClick={handleSaveAttendance}
                >
                  {markSubmitting ? 'Saving Attendance...' : 'Save Period Attendance'}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Add Period Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Schedule New Period">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateEntry}>
          <div className="form-group">
            <label className="form-label">Subject & Instructor Allocation *</label>
            <select
              className="form-control"
              required
              value={form.teacherAssignmentId}
              onChange={(e) => setForm({ ...form, teacherAssignmentId: e.target.value })}
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.class_name} - {a.section_name} | {a.subject_name} ({a.teacher_name})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Day Order *</label>
              <select
                className="form-control"
                required
                value={form.dayOrder}
                onChange={(e) => setForm({ ...form, dayOrder: e.target.value, dayOfWeek: e.target.selectedIndex + 1 })}
              >
                {dayOrders.map((d) => (
                  <option key={d.order} value={d.order}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Period Number *</label>
              <input
                type="number"
                min="1"
                max="12"
                className="form-control"
                required
                value={form.periodNumber}
                onChange={(e) => setForm({ ...form, periodNumber: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input
                type="time"
                className="form-control"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input
                type="time"
                className="form-control"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Classroom / Lab Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. IT-LH-301 or IT-Lab 2"
              value={form.roomName}
              onChange={(e) => setForm({ ...form, roomName: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Verifying & Saving...' : 'Save Period'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Sent SMS Dispatches History Modal */}
      <SentSmsLogModal isOpen={isSmsLogOpen} onClose={() => setIsSmsLogOpen(false)} />
    </div>
  );
}
