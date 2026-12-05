const crypto = require('crypto');

const SEMESTER_DEFAULT_START = '2026-11-30';
const SEMESTER_DEFAULT_END = '2027-04-28';
const DEFAULT_ELIGIBILITY_THRESHOLD = 75;

const PERIOD_TIMINGS = {
  1: { start: '08:15:00', end: '09:15:00', display: '8:15–9:15 AM' },
  2: { start: '09:15:00', end: '10:15:00', display: '9:15–10:15 AM' },
  3: { start: '10:45:00', end: '11:45:00', display: '10:45–11:45 AM' },
  4: { start: '11:45:00', end: '12:45:00', display: '11:45 AM–12:45 PM' },
  5: { start: '13:45:00', end: '14:30:00', display: '1:45–2:30 PM' },
  6: { start: '14:30:00', end: '15:15:00', display: '2:30–3:15 PM' },
  7: { start: '15:15:00', end: '16:00:00', display: '3:15–4:00 PM' },
};

// Source check preserved directly from SKCT timetable vs faculty table
const SOURCE_DISCREPANCIES = [
  {
    id: 'III-IT-G-DAY3-PI-LAB',
    section: 'III IT G',
    sectionName: 'Section G',
    dayOrder: 'III',
    dayLabel: 'Day 3',
    periods: '5–6',
    course: 'Product Innovation Lab (PI LAB)',
    timetableGridFaculty: 'AR (Ms. A. Raihana)',
    facultyTableList: 'AD (Ms. A. Dhivya) / SS (Ms. S. Shivashankar)',
    status: 'FLAGGED_FOR_VERIFICATION',
    note: 'Timetable grid specifies AR while the course faculty table lists AD/SS. Original timetable assignment (AR) is preserved and flagged here for department verification.',
  },
];

const ensuredPools = new WeakSet();

async function ensureAttendanceSchema(db) {
  if (!db || ensuredPools.has(db)) return;

  try {
    // Check whether session_status exists; compatible with both PostgreSQL and MySQL
    const checkRes = await db.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_name = 'attendance_sessions'
         AND column_name IN ('subject_id', 'teacher_id', 'timetable_entry_id', 'day_order', 'working_day_code', 'session_status', 'updated_at', 'updated_by')`
    );
    const existing = new Set((checkRes.rows || []).map((r) => String(r.column_name || r.COLUMN_NAME).toLowerCase()));

    const cols = [
      { name: 'subject_id', pg: 'UUID', mysql: 'VARCHAR(36) NULL' },
      { name: 'teacher_id', pg: 'UUID', mysql: 'VARCHAR(36) NULL' },
      { name: 'timetable_entry_id', pg: 'UUID', mysql: 'VARCHAR(36) NULL' },
      { name: 'day_order', pg: 'VARCHAR(10)', mysql: 'VARCHAR(10) NULL' },
      { name: 'working_day_code', pg: 'VARCHAR(10)', mysql: 'VARCHAR(10) NULL' },
      { name: 'session_status', pg: "VARCHAR(20) NOT NULL DEFAULT 'CONDUCTED'", mysql: "VARCHAR(20) NOT NULL DEFAULT 'CONDUCTED'" },
      { name: 'updated_at', pg: 'TIMESTAMPTZ DEFAULT NOW()', mysql: 'DATETIME NULL DEFAULT CURRENT_TIMESTAMP' },
      { name: 'updated_by', pg: 'UUID', mysql: 'VARCHAR(36) NULL' },
    ];

    const isMysql = Boolean(db.rawPool);
    for (const col of cols) {
      if (!existing.has(col.name)) {
        const def = isMysql ? col.mysql : col.pg;
        await db.query(`ALTER TABLE attendance_sessions ADD COLUMN ${col.name} ${def}`);
      }
    }
    ensuredPools.add(db);
  } catch (err) {
    // Non-fatal if column already added concurrently
    ensuredPools.add(db);
  }
}

function round2(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

function toIsoDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function formatTime12(timeStr) {
  if (!timeStr) return '';
  const parts = String(timeStr).split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || '0', 10);
  if (Number.isNaN(h)) return String(timeStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function getPeriodTimeDisplay(periodNumber, startTime, endTime) {
  const num = Number(periodNumber);
  if (PERIOD_TIMINGS[num]) {
    return PERIOD_TIMINGS[num].display;
  }
  if (startTime && endTime) {
    return `${formatTime12(startTime)}–${formatTime12(endTime)}`;
  }
  return `Period ${num}`;
}

/**
 * Computes additional consecutive classes required to reach target percentage:
 * CEILING((t * conducted - attended) / (1 - t))
 */
function computeRequiredClasses(attended, conducted, thresholdPercent = DEFAULT_ELIGIBILITY_THRESHOLD) {
  const t = Math.min(99.9, Math.max(1, Number(thresholdPercent) || DEFAULT_ELIGIBILITY_THRESHOLD)) / 100;
  if (conducted <= 0) return 0;
  const pct = (attended / conducted) * 100;
  if (pct >= thresholdPercent) return 0;
  const needed = Math.ceil((t * conducted - attended) / (1 - t));
  return Math.max(0, needed);
}

function isRegularInstructionDay(calRow) {
  if (!calRow) return false;
  const isWorking = Boolean(calRow.is_working_day);
  const isHoliday = Boolean(calRow.is_holiday);
  const dayOrder = String(calRow.day_order || '').trim().toUpperCase();
  const activity = String(calRow.activity || '').toLowerCase();

  if (!isWorking || isHoliday) return false;
  if (activity.includes('classes suspended') || activity.includes('holiday')) return false;
  // Dates without an assigned Day Order (e.g. April practical/theory exam dates) must NOT inherit regular timetable sessions
  if (!['I', 'II', 'III', 'IV', 'V'].includes(dayOrder)) return false;
  return true;
}

/**
 * Writes an audit trail entry for attendance marking, corrections, or session cancellations.
 */
async function recordAttendanceAudit(db, { userId, action, entityType = 'attendance_session', entityId, details }) {
  try {
    await db.query(
      `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
      [crypto.randomUUID(), userId || null, action, entityType, entityId || null, JSON.stringify(details || {})]
    );
  } catch (err) {
    console.error('Audit log error (non-fatal):', err.message);
  }
}

/**
 * Resolves calendar metadata + faculty-scoped timetable slots for a given date (used on attendance marking screen).
 */
async function getScheduledSlotsForDate(db, { date, sectionId = null, user = null }) {
  await ensureAttendanceSchema(db);
  const targetDate = toIsoDate(date) || toIsoDate(new Date());

  const calRes = await db.query(
    `SELECT to_char(calendar_date, 'YYYY-MM-DD') AS calendar_date, day_name, working_day_count,
            day_order, activity, is_working_day, is_holiday, is_exam_day
     FROM academic_calendar
     WHERE calendar_date = $1
     LIMIT 1`,
    [targetDate]
  );

  const calendarInfo = calRes.rows[0] || null;
  const regularDay = isRegularInstructionDay(calendarInfo);

  // Determine teacher scope if user is TEACHER
  let scopedTeacherId = null;
  if (user && user.role === 'TEACHER') {
    scopedTeacherId = user.teacherId || null;
    if (!scopedTeacherId) {
      const tRes = await db.query('SELECT id FROM teachers WHERE user_id = $1 LIMIT 1', [user.id]);
      scopedTeacherId = tRes.rows[0]?.id || null;
    }
  }

  if (!calendarInfo || !regularDay) {
    return {
      date: targetDate,
      calendarInfo,
      isRegularTimetableDay: false,
      reason: calendarInfo
        ? calendarInfo.activity || (calendarInfo.is_holiday ? 'Holiday / Non-Working Day' : 'Exam / No Regular Day Order Assigned')
        : 'Date outside Academic Calendar',
      slots: [],
      sourceDiscrepancies: SOURCE_DISCREPANCIES,
    };
  }

  const slotParams = [calendarInfo.day_order];
  let secClause = '';
  if (sectionId) {
    slotParams.push(sectionId);
    secClause = `AND s.id = $${slotParams.length}`;
  }

  const teRes = await db.query(
    `SELECT te.id AS timetable_entry_id, te.day_of_week, te.day_order, te.period_number,
            to_char(te.start_time, 'HH24:MI:SS') AS start_time,
            to_char(te.end_time, 'HH24:MI:SS') AS end_time,
            te.room_name,
            c.id AS class_id, c.class_name,
            s.id AS section_id, s.section_name, s.class_teacher_id, s.co_class_teacher_id,
            sub.id AS subject_id, sub.subject_code, sub.subject_name,
            t.id AS teacher_id, u.full_name AS faculty_name, u.email AS faculty_email
     FROM timetable_entries te
     JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
     JOIN classes c ON ta.class_id = c.id
     JOIN sections s ON ta.section_id = s.id
     JOIN subjects sub ON ta.subject_id = sub.id
     JOIN teachers t ON ta.teacher_id = t.id
     JOIN users u ON t.user_id = u.id
     WHERE te.day_order = $1
     ${secClause}
     ORDER BY s.section_name ASC, te.period_number ASC, u.full_name ASC`,
    slotParams
  );

  // Deduplicate co-taught rows per (section_id, period_number, subject_id)
  const slotMap = new Map();
  for (const row of teRes.rows) {
    const key = `${row.section_id}:${row.period_number}:${row.subject_id}`;
    if (!slotMap.has(key)) {
      slotMap.set(key, {
        timetableEntryId: row.timetable_entry_id,
        sectionId: row.section_id,
        sectionName: row.section_name,
        classId: row.class_id,
        className: row.class_name,
        classTeacherId: row.class_teacher_id,
        coClassTeacherId: row.co_class_teacher_id,
        dayOrder: row.day_order,
        workingDayCount: calendarInfo.working_day_count,
        periodNumber: Number(row.period_number),
        startTime: row.start_time,
        endTime: row.end_time,
        timeDisplay: getPeriodTimeDisplay(row.period_number, row.start_time, row.end_time),
        subjectId: row.subject_id,
        subjectCode: row.subject_code,
        subjectName: row.subject_name,
        roomName: row.room_name,
        teacherIds: [row.teacher_id],
        facultyNames: [row.faculty_name],
      });
    } else {
      const existing = slotMap.get(key);
      if (!existing.teacherIds.includes(row.teacher_id)) {
        existing.teacherIds.push(row.teacher_id);
        existing.facultyNames.push(row.faculty_name);
      }
    }
  }

  let slots = Array.from(slotMap.values());
  // For TEACHER login, filter strictly to slots assigned to this faculty (or class tutor section if tutor)
  if (scopedTeacherId) {
    slots = slots.filter(
      (s) =>
        s.teacherIds.includes(scopedTeacherId) ||
        s.classTeacherId === scopedTeacherId ||
        s.coClassTeacherId === scopedTeacherId
    );
  }

  // Attach existing DB attendance session status for this date
  const sessParams = [targetDate];
  let sessSecClause = '';
  if (sectionId) {
    sessParams.push(sectionId);
    sessSecClause = `AND att.section_id = $2`;
  }
  const sessRes = await db.query(
    `SELECT att.id, att.section_id, att.period_number, att.session_status, att.subject_id,
            COUNT(ar.id) AS total_marked,
            COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
            COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count
     FROM attendance_sessions att
     LEFT JOIN attendance_records ar ON att.id = ar.session_id
     WHERE att.attendance_date = $1 ${sessSecClause}
     GROUP BY att.id, att.section_id, att.period_number, att.session_status, att.subject_id`,
    sessParams
  );

  const sessByKey = new Map();
  for (const s of sessRes.rows) {
    sessByKey.set(`${s.section_id}:${Number(s.period_number)}`, s);
  }

  const todayIso = toIsoDate(new Date());
  slots = slots.map((s) => {
    const dbSess = sessByKey.get(`${s.sectionId}:${s.periodNumber}`);
    const totalMarked = Number(dbSess?.total_marked || 0);
    let sessionStatus = 'SCHEDULED';
    if (dbSess?.session_status === 'CANCELLED') {
      sessionStatus = 'CANCELLED';
    } else if (dbSess && totalMarked > 0) {
      sessionStatus = 'CONDUCTED';
    } else if (targetDate <= todayIso) {
      sessionStatus = 'NOT_MARKED';
    }

    return {
      ...s,
      facultyDisplay: s.facultyNames.join(', '),
      attendanceSessionId: dbSess?.id || null,
      sessionStatus,
      totalMarked,
      presentCount: Number(dbSess?.present_count || 0),
      absentCount: Number(dbSess?.absent_count || 0),
      hasDiscrepancyFlag:
        s.sectionName === 'Section G' &&
        s.dayOrder === 'III' &&
        (s.periodNumber === 5 || s.periodNumber === 6) &&
        s.subjectCode === 'PI LAB',
    };
  });

  return {
    date: targetDate,
    calendarInfo,
    isRegularTimetableDay: true,
    slots,
    sourceDiscrepancies: SOURCE_DISCREPANCIES,
  };
}

/**
 * Core Unified Timetable-Based Attendance Analytics Engine.
 * Drives Dashboard, Reports UI, Student/Faculty Analytics, and ExcelJS Exports identically.
 */
async function computeSemesterAttendanceAnalytics(db, filters = {}, user = null) {
  await ensureAttendanceSchema(db);

  const threshold = Math.min(100, Math.max(1, Number(filters.threshold || DEFAULT_ELIGIBILITY_THRESHOLD)));
  const startDate = filters.startDate ? toIsoDate(filters.startDate) : SEMESTER_DEFAULT_START;
  const endDate = filters.endDate ? toIsoDate(filters.endDate) : SEMESTER_DEFAULT_END;
  const academicYearId = filters.academicYearId && filters.academicYearId !== 'ALL' ? filters.academicYearId : null;
  const semester = filters.semester && filters.semester !== 'ALL' ? String(filters.semester).trim().toUpperCase() : null;
  const department = filters.department && filters.department !== 'ALL' ? String(filters.department).trim() : null;
  const sectionIdFilter = filters.sectionId && filters.sectionId !== 'ALL' ? filters.sectionId : null;
  const subjectIdFilter = filters.subjectId && filters.subjectId !== 'ALL' ? filters.subjectId : null;
  const facultyIdFilter = filters.facultyId && filters.facultyId !== 'ALL' ? filters.facultyId : null;
  const studentIdFilter = filters.studentId && filters.studentId !== 'ALL' ? filters.studentId : null;
  const dayOrderFilter = filters.dayOrder && filters.dayOrder !== 'ALL' ? String(filters.dayOrder).trim().toUpperCase() : null;
  const periodFilter = filters.periodNumber && filters.periodNumber !== 'ALL' ? Number(filters.periodNumber) : null;
  const statusFilter = filters.status && filters.status !== 'ALL' ? String(filters.status).trim().toUpperCase() : null;

  // Role scoping
  let roleScopedStudentIds = null;
  let roleScopedTeacherId = null;
  if (user) {
    if (user.role === 'STUDENT') {
      const sId = user.studentId || (await db.query('SELECT id FROM students WHERE user_id = $1 LIMIT 1', [user.id])).rows[0]?.id;
      if (sId) roleScopedStudentIds = new Set([sId]);
    } else if (user.role === 'PARENT') {
      const pRes = await db.query(
        `SELECT ps.student_id FROM parent_students ps JOIN parents p ON ps.parent_id = p.id WHERE p.user_id = $1`,
        [user.id]
      );
      roleScopedStudentIds = new Set(pRes.rows.map((r) => r.student_id));
    } else if (user.role === 'TEACHER') {
      roleScopedTeacherId =
        user.teacherId || (await db.query('SELECT id FROM teachers WHERE user_id = $1 LIMIT 1', [user.id])).rows[0]?.id || null;
    }
  }

  // 1. Fetch academic calendar within date range
  const calParams = [startDate, endDate];
  let calExtraWhere = '';
  if (academicYearId) {
    calParams.push(academicYearId);
    calExtraWhere += ` AND academic_year_id = $${calParams.length}`;
  }
  if (semester) {
    calParams.push(semester);
    calExtraWhere += ` AND UPPER(COALESCE(semester, 'EVEN')) = $${calParams.length}`;
  }

  const calRes = await db.query(
    `SELECT id, academic_year_id, semester, to_char(calendar_date, 'YYYY-MM-DD') AS calendar_date,
            day_name, working_day_count, day_order, activity, is_working_day, is_holiday, is_exam_day
     FROM academic_calendar
     WHERE calendar_date >= $1 AND calendar_date <= $2 ${calExtraWhere}
     ORDER BY calendar_date ASC`,
    calParams
  );
  const calendarRows = calRes.rows;

  // 2. Fetch sections + academic years + classes
  const secRes = await db.query(
    `SELECT s.id, s.section_name, s.class_id, s.class_teacher_id, s.co_class_teacher_id,
            c.class_name, c.academic_year_id, ay.name AS academic_year_name
     FROM sections s
     JOIN classes c ON s.class_id = c.id
     JOIN academic_years ay ON c.academic_year_id = ay.id
     ORDER BY c.class_name ASC, s.section_name ASC`
  );
  let sections = secRes.rows;
  if (academicYearId) {
    sections = sections.filter((s) => s.academic_year_id === academicYearId);
  }
  if (sectionIdFilter) {
    sections = sections.filter((s) => s.id === sectionIdFilter);
  }
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  // 3. Fetch master timetable entries across allowed sections
  const ttRes = await db.query(
    `SELECT te.id AS timetable_entry_id, te.day_of_week, te.day_order, te.period_number,
            to_char(te.start_time, 'HH24:MI:SS') AS start_time,
            to_char(te.end_time, 'HH24:MI:SS') AS end_time,
            te.room_name,
            ta.section_id, ta.class_id, ta.subject_id, ta.teacher_id, ta.academic_year_id,
            sub.subject_code, sub.subject_name,
            t.employee_number, t.department,
            u.full_name AS faculty_name, u.email AS faculty_email
     FROM timetable_entries te
     JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
     JOIN subjects sub ON ta.subject_id = sub.id
     JOIN teachers t ON ta.teacher_id = t.id
     JOIN users u ON t.user_id = u.id
     ORDER BY te.day_of_week ASC, te.period_number ASC, u.full_name ASC`
  );

  // Deduplicate co-taught rows per (section_id, day_order, period_number, subject_id)
  const slotBySectionDay = new Map();
  const slotDedup = new Map();
  const subjectsById = new Map();
  const teachersById = new Map();

  for (const row of ttRes.rows) {
    if (!sectionMap.has(row.section_id)) continue;
    if (department && row.department && row.department.toLowerCase() !== department.toLowerCase()) continue;

    subjectsById.set(row.subject_id, {
      id: row.subject_id,
      subject_code: row.subject_code,
      subject_name: row.subject_name,
    });
    teachersById.set(row.teacher_id, {
      id: row.teacher_id,
      employee_number: row.employee_number,
      full_name: row.faculty_name,
      email: row.faculty_email,
      department: row.department,
    });

    const dOrder = String(row.day_order || '').trim().toUpperCase();
    const pNum = Number(row.period_number);
    const dedupKey = `${row.section_id}:${dOrder}:${pNum}:${row.subject_id}`;

    if (!slotDedup.has(dedupKey)) {
      const slotObj = {
        timetableEntryId: row.timetable_entry_id,
        sectionId: row.section_id,
        sectionName: sectionMap.get(row.section_id)?.section_name || '',
        className: sectionMap.get(row.section_id)?.class_name || '',
        dayOrder: dOrder,
        periodNumber: pNum,
        startTime: row.start_time,
        endTime: row.end_time,
        timeDisplay: getPeriodTimeDisplay(pNum, row.start_time, row.end_time),
        roomName: row.room_name,
        subjectId: row.subject_id,
        subjectCode: row.subject_code,
        subjectName: row.subject_name,
        teacherIds: [row.teacher_id],
        facultyNames: [row.faculty_name],
      };
      slotDedup.set(dedupKey, slotObj);
      const sdKey = `${row.section_id}:${dOrder}`;
      if (!slotBySectionDay.has(sdKey)) slotBySectionDay.set(sdKey, []);
      slotBySectionDay.get(sdKey).push(slotObj);
    } else {
      const existing = slotDedup.get(dedupKey);
      if (!existing.teacherIds.includes(row.teacher_id)) {
        existing.teacherIds.push(row.teacher_id);
        existing.facultyNames.push(row.faculty_name);
      }
    }
  }

  // 4. Fetch enrolled students for scoped sections
  const studRes = await db.query(
    `SELECT st.id, st.admission_number, st.full_name, st.status,
            se.roll_number, se.section_id, se.class_id,
            sec.section_name, c.class_name
     FROM students st
     JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
     JOIN sections sec ON se.section_id = sec.id
     JOIN classes c ON se.class_id = c.id
     WHERE st.status = 'ACTIVE'
     ORDER BY sec.section_name ASC,
              NULLIF(regexp_replace(se.roll_number, '\\D', '', 'g'), '')::int ASC NULLS LAST,
              se.roll_number ASC,
              st.admission_number ASC,
              st.full_name ASC`
  );

  let students = studRes.rows.filter((st) => sectionMap.has(st.section_id));
  if (roleScopedStudentIds) {
    students = students.filter((st) => roleScopedStudentIds.has(st.id));
  }
  if (studentIdFilter) {
    students = students.filter((st) => st.id === studentIdFilter);
  }
  const studentMap = new Map(students.map((st) => [st.id, st]));
  const studentsBySection = new Map();
  for (const st of students) {
    if (!studentsBySection.has(st.section_id)) studentsBySection.set(st.section_id, []);
    studentsBySection.get(st.section_id).push(st);
  }

  // 5. Fetch all attendance_sessions & attendance_records in date window
  const attSessRes = await db.query(
    `SELECT att.id, att.section_id, to_char(att.attendance_date, 'YYYY-MM-DD') AS attendance_date,
            att.period_number, att.marked_by, att.subject_id, att.teacher_id,
            att.timetable_entry_id, att.day_order, att.working_day_code,
            COALESCE(att.session_status, 'CONDUCTED') AS session_status,
            u.full_name AS marked_by_name
     FROM attendance_sessions att
     LEFT JOIN teachers t ON att.marked_by = t.id
     LEFT JOIN users u ON t.user_id = u.id
     WHERE att.attendance_date >= $1 AND att.attendance_date <= $2`,
    [startDate, endDate]
  );

  const dbSessionMap = new Map();
  const sessionIds = [];
  for (const s of attSessRes.rows) {
    if (!sectionMap.has(s.section_id)) continue;
    const key = `${s.attendance_date}:${s.section_id}:${Number(s.period_number)}`;
    dbSessionMap.set(key, s);
    sessionIds.push(s.id);
  }

  const recordsBySessionId = new Map();
  if (sessionIds.length > 0) {
    // Query records within date window by joining attendance_sessions directly (safe on both PG & MySQL without huge IN arrays)
    const recRes = await db.query(
      `SELECT ar.id, ar.session_id, ar.student_id, ar.status, ar.remarks,
              to_char(ar.updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
       FROM attendance_records ar
       JOIN attendance_sessions att ON ar.session_id = att.id
       WHERE att.attendance_date >= $1 AND att.attendance_date <= $2`,
      [startDate, endDate]
    );
    for (const r of recRes.rows) {
      if (!recordsBySessionId.has(r.session_id)) recordsBySessionId.set(r.session_id, []);
      recordsBySessionId.get(r.session_id).push(r);
    }
  }

  // 6. Generate full scheduled session timeline from academic_calendar × section timetable_entries
  const todayIso = toIsoDate(new Date());
  const scheduledSessions = [];
  const calendarSummaryRows = [];

  for (const cal of calendarRows) {
    const regularDay = isRegularInstructionDay(cal);
    const dOrder = String(cal.day_order || '').trim().toUpperCase();

    if (dayOrderFilter && dOrder !== dayOrderFilter) continue;

    for (const sec of sections) {
      let daySectionSlots = regularDay ? slotBySectionDay.get(`${sec.id}:${dOrder}`) || [] : [];

      if (periodFilter !== null) {
        daySectionSlots = daySectionSlots.filter((sl) => sl.periodNumber === periodFilter);
      }
      if (subjectIdFilter) {
        daySectionSlots = daySectionSlots.filter((sl) => sl.subjectId === subjectIdFilter);
      }
      if (facultyIdFilter) {
        daySectionSlots = daySectionSlots.filter((sl) => sl.teacherIds.includes(facultyIdFilter));
      }
      if (roleScopedTeacherId) {
        daySectionSlots = daySectionSlots.filter(
          (sl) =>
            sl.teacherIds.includes(roleScopedTeacherId) ||
            sec.class_teacher_id === roleScopedTeacherId ||
            sec.co_class_teacher_id === roleScopedTeacherId
        );
      }

      let secScheduled = 0;
      let secConducted = 0;
      let secCancelled = 0;
      let secUnmarked = 0;

      for (const sl of daySectionSlots) {
        const dbSess = dbSessionMap.get(`${cal.calendar_date}:${sec.id}:${sl.periodNumber}`);
        const rawRecs = dbSess ? recordsBySessionId.get(dbSess.id) || [] : [];
        // Keep only records belonging to scoped students (prevent orphaned/filtered duplicates)
        const scopedRecs = rawRecs.filter((r) => studentMap.has(r.student_id));

        let sessionStatus = 'SCHEDULED';
        if (dbSess && dbSess.session_status === 'CANCELLED') {
          sessionStatus = 'CANCELLED';
        } else if (dbSess && rawRecs.length > 0) {
          sessionStatus = 'CONDUCTED';
        } else if (cal.calendar_date <= todayIso) {
          sessionStatus = 'NOT_MARKED';
        }

        if (statusFilter && ['SCHEDULED', 'CONDUCTED', 'CANCELLED', 'NOT_MARKED'].includes(statusFilter)) {
          if (sessionStatus !== statusFilter) continue;
        }

        secScheduled += 1;
        if (sessionStatus === 'CONDUCTED') secConducted += 1;
        else if (sessionStatus === 'CANCELLED') secCancelled += 1;
        else secUnmarked += 1;

        scheduledSessions.push({
          date: cal.calendar_date,
          weekday: cal.day_name,
          workingDayCount: cal.working_day_count || '',
          dayOrder: dOrder,
          activity: cal.activity || '',
          sectionId: sec.id,
          sectionName: sec.section_name,
          className: sec.class_name,
          periodNumber: sl.periodNumber,
          timeDisplay: sl.timeDisplay,
          subjectId: sl.subjectId,
          subjectCode: sl.subjectCode,
          subjectName: sl.subjectName,
          roomName: sl.roomName,
          teacherIds: sl.teacherIds,
          facultyNames: sl.facultyNames,
          facultyDisplay: sl.facultyNames.join(', '),
          attendanceSessionId: dbSess?.id || null,
          sessionStatus,
          records: scopedRecs,
          rawRecordCount: rawRecs.length,
        });
      }

      calendarSummaryRows.push({
        date: cal.calendar_date,
        weekday: cal.day_name,
        workingDayCount: cal.working_day_count || '-',
        dayOrder: dOrder || '-',
        calendarActivity: cal.activity || (cal.is_holiday ? 'Holiday' : cal.is_working_day ? 'Regular Working Day' : 'Non-Working Day'),
        sectionId: sec.id,
        sectionName: sec.section_name,
        className: sec.class_name,
        scheduledSessions: secScheduled,
        conductedSessions: secConducted,
        cancelledSessions: secCancelled,
        unmarkedSessions: secUnmarked,
      });
    }
  }

  // 7. Compute Student × Subject Attendance Matrix, Student Overall Summary, Subject Summary, Section Summary, Faculty Summary, Daily Records, Defaulters
  const sectionSubjectsMap = new Map(); // sectionId -> Map(subjectId -> meta)
  for (const ss of scheduledSessions) {
    if (!sectionSubjectsMap.has(ss.sectionId)) sectionSubjectsMap.set(ss.sectionId, new Map());
    sectionSubjectsMap.get(ss.sectionId).set(ss.subjectId, {
      subjectId: ss.subjectId,
      subjectCode: ss.subjectCode,
      subjectName: ss.subjectName,
    });
  }

  // Map: `${studentId}:${subjectId}` -> stats
  const studentSubjectStats = new Map();
  // Map: `${sectionId}:${subjectId}` -> stats
  const sectionSubjectStats = new Map();
  // Map: teacherId -> stats
  const facultyStatsMap = new Map();

  for (const st of students) {
    const subs = sectionSubjectsMap.get(st.section_id);
    if (!subs) continue;
    for (const sub of subs.values()) {
      studentSubjectStats.set(`${st.id}:${sub.subjectId}`, {
        studentId: st.id,
        registerNumber: st.admission_number,
        rollNumber: st.roll_number,
        studentName: st.full_name,
        sectionId: st.section_id,
        sectionName: st.section_name,
        className: st.class_name,
        subjectId: sub.subjectId,
        subjectCode: sub.subjectCode,
        subjectName: sub.subjectName,
        scheduledSessions: 0,
        conductedSessions: 0,
        attendedSessions: 0,
        absentSessions: 0,
        lateOrOdSessions: 0,
      });
    }
  }

  const dailyAttendanceDetails = [];

  for (const sess of scheduledSessions) {
    const secSubKey = `${sess.sectionId}:${sess.subjectId}`;
    if (!sectionSubjectStats.has(secSubKey)) {
      sectionSubjectStats.set(secSubKey, {
        sectionId: sess.sectionId,
        sectionName: sess.sectionName,
        className: sess.className,
        subjectId: sess.subjectId,
        subjectCode: sess.subjectCode,
        subjectName: sess.subjectName,
        scheduledSessions: 0,
        conductedSessions: 0,
        cancelledSessions: 0,
        unmarkedSessions: 0,
        totalStudents: (studentsBySection.get(sess.sectionId) || []).length,
        totalPresentRecords: 0,
        totalAbsentRecords: 0,
        totalLateOrOdRecords: 0,
      });
    }
    const secSub = sectionSubjectStats.get(secSubKey);
    secSub.scheduledSessions += 1;
    if (sess.sessionStatus === 'CONDUCTED') secSub.conductedSessions += 1;
    else if (sess.sessionStatus === 'CANCELLED') secSub.cancelledSessions += 1;
    else secSub.unmarkedSessions += 1;

    // Faculty aggregation (credits 1 scheduled/conducted session per taught slot for that faculty)
    for (let idx = 0; idx < sess.teacherIds.length; idx += 1) {
      const tId = sess.teacherIds[idx];
      const tMeta = teachersById.get(tId);
      if (facultyIdFilter && tId !== facultyIdFilter) continue;
      if (roleScopedTeacherId && tId !== roleScopedTeacherId) continue;

      if (!facultyStatsMap.has(tId)) {
        facultyStatsMap.set(tId, {
          teacherId: tId,
          employeeNumber: tMeta?.employee_number || '',
          facultyName: tMeta?.full_name || sess.facultyNames[idx] || '',
          email: tMeta?.email || '',
          sectionsSet: new Set(),
          subjectsSet: new Set(),
          scheduledSessions: 0,
          conductedSessions: 0,
          cancelledSessions: 0,
          unmarkedSessions: 0,
          totalPresentRecords: 0,
          totalAbsentRecords: 0,
        });
      }
      const fAgg = facultyStatsMap.get(tId);
      fAgg.sectionsSet.add(sess.sectionName);
      fAgg.subjectsSet.add(`${sess.subjectCode}`);
      fAgg.scheduledSessions += 1;
      if (sess.sessionStatus === 'CONDUCTED') fAgg.conductedSessions += 1;
      else if (sess.sessionStatus === 'CANCELLED') fAgg.cancelledSessions += 1;
      else fAgg.unmarkedSessions += 1;
    }

    const secStudents = studentsBySection.get(sess.sectionId) || [];
    for (const st of secStudents) {
      const key = `${st.id}:${sess.subjectId}`;
      const stSub = studentSubjectStats.get(key);
      if (stSub) stSub.scheduledSessions += 1;
    }

    // Only CONDUCTED sessions with records count in attendance calculations!
    if (sess.sessionStatus === 'CONDUCTED') {
      const recByStudent = new Map(sess.records.map((r) => [r.student_id, r]));

      for (const st of secStudents) {
        const rec = recByStudent.get(st.id);
        if (!rec) continue;

        const key = `${st.id}:${sess.subjectId}`;
        const stSub = studentSubjectStats.get(key);
        const rawStatus = String(rec.status || 'PRESENT').toUpperCase();
        const isPresent = rawStatus === 'PRESENT';
        const isAbsent = rawStatus === 'ABSENT';
        const isLateOrOd = rawStatus === 'LATE' || rawStatus === 'ON_LEAVE';

        if (stSub) {
          stSub.conductedSessions += 1;
          if (isPresent) stSub.attendedSessions += 1;
          else if (isAbsent) stSub.absentSessions += 1;
          else if (isLateOrOd) stSub.lateOrOdSessions += 1;
        }

        if (isPresent) secSub.totalPresentRecords += 1;
        else if (isAbsent) secSub.totalAbsentRecords += 1;
        else if (isLateOrOd) secSub.totalLateOrOdRecords += 1;

        for (const tId of sess.teacherIds) {
          const fAgg = facultyStatsMap.get(tId);
          if (!fAgg) continue;
          if (isPresent) fAgg.totalPresentRecords += 1;
          else if (isAbsent) fAgg.totalAbsentRecords += 1;
        }

        const displayStatus =
          rawStatus === 'ON_LEAVE'
            ? 'OD'
            : rawStatus;

        if (
          !statusFilter ||
          !['PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'OD'].includes(statusFilter) ||
          statusFilter === rawStatus ||
          (statusFilter === 'OD' && (rawStatus === 'ON_LEAVE' || rawStatus === 'LATE'))
        ) {
          dailyAttendanceDetails.push({
            date: sess.date,
            weekday: sess.weekday,
            workingDayCount: sess.workingDayCount,
            dayOrder: sess.dayOrder,
            sectionId: sess.sectionId,
            sectionName: sess.sectionName,
            className: sess.className,
            periodNumber: sess.periodNumber,
            timeDisplay: sess.timeDisplay,
            subjectId: sess.subjectId,
            subjectCode: sess.subjectCode,
            subjectName: sess.subjectName,
            facultyDisplay: sess.facultyDisplay,
            studentId: st.id,
            registerNumber: st.admission_number,
            rollNumber: st.roll_number,
            studentName: st.full_name,
            attendanceStatus: displayStatus,
            remarks: rec.remarks || null,
            updatedAt: rec.updated_at || null,
          });
        }
      }
    }
  }

  // Finalize Subject-wise Attendance rows (Sheet 2)
  const subjectWiseAttendance = [];
  const defaulters = [];

  for (const row of studentSubjectStats.values()) {
    const pct = row.conductedSessions > 0 ? round2((row.attendedSessions / row.conductedSessions) * 100) : null;
    const isShortage = row.conductedSessions > 0 && pct < threshold;
    const eligibilityStatus =
      row.conductedSessions === 0
        ? 'No Conducted Sessions'
        : isShortage
        ? 'Attendance Shortage'
        : 'Eligible';
    const shortagePercentage = isShortage ? round2(threshold - pct) : 0;
    const requiredAdditionalClasses = computeRequiredClasses(row.attendedSessions, row.conductedSessions, threshold);

    const enriched = {
      ...row,
      attendancePercentage: pct,
      eligibilityStatus,
      isShortage,
      shortagePercentage,
      requiredAdditionalClasses,
    };
    subjectWiseAttendance.push(enriched);

    if (isShortage) {
      defaulters.push({
        scope: 'SUBJECT',
        registerNumber: row.registerNumber,
        rollNumber: row.rollNumber,
        studentName: row.studentName,
        sectionName: row.sectionName,
        subjectName: `${row.subjectName} (${row.subjectCode})`,
        subjectCode: row.subjectCode,
        totalConductedSessions: row.conductedSessions,
        attendedSessions: row.attendedSessions,
        absentSessions: row.absentSessions,
        attendancePercentage: pct,
        shortagePercentage,
        requiredAdditionalClasses,
      });
    }
  }

  // Finalize Overall Semester Summary per Student (Sheet 1) — combined attended / combined conducted!
  const overallStudentTotals = new Map();
  for (const st of students) {
    overallStudentTotals.set(st.id, {
      studentId: st.id,
      registerNumber: st.admission_number,
      rollNumber: st.roll_number,
      studentName: st.full_name,
      sectionId: st.section_id,
      sectionName: st.section_name,
      className: st.class_name,
      totalScheduledSessions: 0,
      totalConductedSessions: 0,
      totalAttendedSessions: 0,
      totalAbsences: 0,
      totalLateOrOdSessions: 0,
    });
  }

  for (const row of subjectWiseAttendance) {
    const agg = overallStudentTotals.get(row.studentId);
    if (!agg) continue;
    agg.totalScheduledSessions += row.scheduledSessions;
    agg.totalConductedSessions += row.conductedSessions;
    agg.totalAttendedSessions += row.attendedSessions;
    agg.totalAbsences += row.absentSessions;
    agg.totalLateOrOdSessions += row.lateOrOdSessions;
  }

  let overallStudentSummary = Array.from(overallStudentTotals.values()).map((agg) => {
    const pct = agg.totalConductedSessions > 0 ? round2((agg.totalAttendedSessions / agg.totalConductedSessions) * 100) : null;
    const isShortage = agg.totalConductedSessions > 0 && pct < threshold;
    const eligibilityStatus =
      agg.totalConductedSessions === 0
        ? 'No Conducted Sessions'
        : isShortage
        ? 'Attendance Shortage'
        : 'Eligible';
    const shortagePercentage = isShortage ? round2(threshold - pct) : 0;
    const requiredAdditionalClasses = computeRequiredClasses(agg.totalAttendedSessions, agg.totalConductedSessions, threshold);

    return {
      ...agg,
      overallAttendancePercentage: pct,
      eligibilityStatus,
      isShortage,
      shortagePercentage,
      requiredAdditionalClasses,
    };
  });

  if (statusFilter === 'SHORTAGE') {
    overallStudentSummary = overallStudentSummary.filter((s) => s.isShortage);
  } else if (statusFilter === 'ELIGIBLE') {
    overallStudentSummary = overallStudentSummary.filter((s) => s.totalConductedSessions > 0 && !s.isShortage);
  }

  // Also include Overall student defaulters at top of defaulters list if below threshold
  const overallDefaulters = overallStudentSummary
    .filter((s) => s.isShortage)
    .map((s) => ({
      scope: 'OVERALL',
      registerNumber: s.registerNumber,
      rollNumber: s.rollNumber,
      studentName: s.studentName,
      sectionName: s.sectionName,
      subjectName: 'Overall Semester (All Subjects)',
      subjectCode: 'OVERALL',
      totalConductedSessions: s.totalConductedSessions,
      attendedSessions: s.totalAttendedSessions,
      absentSessions: s.totalAbsences,
      attendancePercentage: s.overallAttendancePercentage,
      shortagePercentage: s.shortagePercentage,
      requiredAdditionalClasses: s.requiredAdditionalClasses,
    }));

  // Finalize Subject Summary (Sheet 3)
  const subjectSummary = Array.from(sectionSubjectStats.values())
    .map((s) => {
      const denom = s.totalPresentRecords + s.totalAbsentRecords + s.totalLateOrOdRecords;
      const classAveragePercentage = denom > 0 ? round2((s.totalPresentRecords / denom) * 100) : null;
      return {
        ...s,
        classAveragePercentage,
      };
    })
    .sort((a, b) => a.sectionName.localeCompare(b.sectionName) || a.subjectCode.localeCompare(b.subjectCode));

  // Finalize Consolidated Section Comparison
  const sectionComparison = sections.map((sec) => {
    const secSessions = scheduledSessions.filter((s) => s.sectionId === sec.id);
    const secStudents = overallStudentSummary.filter((s) => s.sectionId === sec.id);
    const conducted = secSessions.filter((s) => s.sessionStatus === 'CONDUCTED').length;
    const cancelled = secSessions.filter((s) => s.sessionStatus === 'CANCELLED').length;
    const unmarked = secSessions.filter((s) => s.sessionStatus === 'NOT_MARKED' || s.sessionStatus === 'SCHEDULED').length;

    const totalConductedRecs = secStudents.reduce((a, b) => a + b.totalConductedSessions, 0);
    const totalAttendedRecs = secStudents.reduce((a, b) => a + b.totalAttendedSessions, 0);
    const totalAbsentRecs = secStudents.reduce((a, b) => a + b.totalAbsences, 0);
    const overallPct = totalConductedRecs > 0 ? round2((totalAttendedRecs / totalConductedRecs) * 100) : null;

    return {
      sectionId: sec.id,
      className: sec.class_name,
      sectionName: sec.section_name,
      totalStudents: secStudents.length,
      scheduledSessions: secSessions.length,
      conductedSessions: conducted,
      cancelledSessions: cancelled,
      unmarkedSessions: unmarked,
      totalPresentRecords: totalAttendedRecs,
      totalAbsentRecords: totalAbsentRecs,
      overallAttendancePercentage: overallPct,
      studentsBelowThreshold: secStudents.filter((s) => s.isShortage).length,
    };
  });

  // Finalize Faculty Summary
  const facultySummary = Array.from(facultyStatsMap.values())
    .map((f) => {
      const denom = f.totalPresentRecords + f.totalAbsentRecords;
      return {
        teacherId: f.teacherId,
        employeeNumber: f.employeeNumber,
        facultyName: f.facultyName,
        email: f.email,
        sectionsHandled: Array.from(f.sectionsSet).sort().join(', '),
        subjectsHandled: Array.from(f.subjectsSet).sort().join(', '),
        scheduledSessions: f.scheduledSessions,
        conductedSessions: f.conductedSessions,
        cancelledSessions: f.cancelledSessions,
        unmarkedSessions: f.unmarkedSessions,
        totalPresentRecords: f.totalPresentRecords,
        totalAbsentRecords: f.totalAbsentRecords,
        attendancePercentage: denom > 0 ? round2((f.totalPresentRecords / denom) * 100) : null,
      };
    })
    .sort((a, b) => a.facultyName.localeCompare(b.facultyName));

  // Dashboard Headline KPIs (combined numerator / denominator!)
  const totalScheduledSessions = scheduledSessions.length;
  const totalConductedSessions = scheduledSessions.filter((s) => s.sessionStatus === 'CONDUCTED').length;
  const totalCancelledSessions = scheduledSessions.filter((s) => s.sessionStatus === 'CANCELLED').length;
  const totalUnmarkedSessions = scheduledSessions.filter((s) => s.sessionStatus === 'NOT_MARKED' || s.sessionStatus === 'SCHEDULED').length;
  const totalPresentRecords = overallStudentSummary.reduce((a, b) => a + b.totalAttendedSessions, 0);
  const totalConductedRecords = overallStudentSummary.reduce((a, b) => a + b.totalConductedSessions, 0);
  const totalAbsences = overallStudentSummary.reduce((a, b) => a + b.totalAbsences, 0);
  const overallSemesterPercentage = totalConductedRecords > 0 ? round2((totalPresentRecords / totalConductedRecords) * 100) : null;
  const studentsBelowThresholdCount = overallStudentSummary.filter((s) => s.isShortage).length;

  // Fetch filter dropdown metadata
  const ayRes = await db.query(`SELECT id, name, start_date, end_date, is_current FROM academic_years ORDER BY name DESC`);

  return {
    filters: {
      startDate,
      endDate,
      threshold,
      academicYearId,
      semester,
      department,
      sectionId: sectionIdFilter,
      subjectId: subjectIdFilter,
      facultyId: facultyIdFilter,
      studentId: studentIdFilter,
      dayOrder: dayOrderFilter,
      periodNumber: periodFilter,
      status: statusFilter,
    },
    kpis: {
      overallSemesterPercentage,
      totalScheduledSessions,
      totalConductedSessions,
      totalCancelledSessions,
      totalUnmarkedSessions,
      totalPresentRecords,
      totalAbsences,
      totalStudents: overallStudentSummary.length,
      studentsBelowThresholdCount,
      thresholdPercentage: threshold,
    },
    sectionComparison,
    subjectSummary,
    overallStudentSummary,
    subjectWiseAttendance,
    defaulters: [...overallDefaulters, ...defaulters],
    dailyAttendanceDetails,
    absenteeDetails: dailyAttendanceDetails.filter((d) => d.attendanceStatus === 'ABSENT'),
    calendarSummaryRows,
    facultySummary,
    scheduledSessions: scheduledSessions.map(({ records, ...rest }) => ({
      ...rest,
      markedRecordsCount: records.length,
    })),
    sourceDiscrepancies: SOURCE_DISCREPANCIES,
    filterOptions: {
      academicYears: ayRes.rows,
      sections: secRes.rows,
      subjects: Array.from(subjectsById.values()).sort((a, b) => a.subject_code.localeCompare(b.subject_code)),
      faculty: Array.from(teachersById.values()).sort((a, b) => a.full_name.localeCompare(b.full_name)),
      students: students.map((s) => ({
        id: s.id,
        registerNumber: s.admission_number,
        rollNumber: s.roll_number,
        fullName: s.full_name,
        sectionId: s.section_id,
        sectionName: s.section_name,
      })),
    },
  };
}

module.exports = {
  SEMESTER_DEFAULT_START,
  SEMESTER_DEFAULT_END,
  DEFAULT_ELIGIBILITY_THRESHOLD,
  PERIOD_TIMINGS,
  SOURCE_DISCREPANCIES,
  ensureAttendanceSchema,
  computeRequiredClasses,
  getPeriodTimeDisplay,
  recordAttendanceAudit,
  getScheduledSlotsForDate,
  computeSemesterAttendanceAnalytics,
};
