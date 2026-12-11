const { randomUUID } = require('crypto');
const { getAppConfig } = require('../config/appConfig');
const {
  ensureAttendanceSchema,
  getScheduledSlotsForDate,
  recordAttendanceAudit,
} = require('../services/attendanceAnalyticsService');

/**
 * Attendance Controller
 * Manages daily attendance sessions and student attendance records.
 */

async function getSessions(req, res, next) {
  try {
    const { sectionId, date, startDate, endDate } = req.query;

    let query = `
      SELECT att.id, att.section_id, att.attendance_date, att.period_number, att.created_at,
             s.section_name, c.class_name,
             u.full_name AS marked_by_teacher_name,
             COUNT(ar.id) AS total_records,
             COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
             COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
             COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM attendance_sessions att
      JOIN sections s ON att.section_id = s.id
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN teachers t ON att.marked_by = t.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN attendance_records ar ON att.id = ar.session_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    // Scope sessions to assigned sections for faculty
    if (req.user && req.user.role === 'TEACHER') {
      let tId = req.user.teacherId;
      if (!tId) {
        const tLookup = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        tId = tLookup.rows[0]?.id;
      }
      if (tId) {
        query += ` AND (att.section_id IN (SELECT section_id FROM teacher_assignments WHERE teacher_id = $${pIdx})
                        OR att.section_id IN (SELECT id FROM sections WHERE class_teacher_id = $${pIdx} OR co_class_teacher_id = $${pIdx}))`;
        params.push(tId);
        pIdx++;
      }
    }

    if (sectionId) {
      query += ` AND att.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (date) {
      query += ` AND att.attendance_date = $${pIdx}`;
      params.push(date);
      pIdx++;
    } else if (startDate && endDate) {
      query += ` AND att.attendance_date BETWEEN $${pIdx} AND $${pIdx + 1}`;
      params.push(startDate, endDate);
      pIdx += 2;
    }

    query += ` GROUP BY att.id, att.section_id, att.attendance_date, att.period_number, att.created_at,
                        s.section_name, c.class_name, u.full_name
               ORDER BY att.attendance_date DESC, att.period_number ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, sessions: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getSessionDetails(req, res, next) {
  try {
    const { id } = req.params;

    const sessionRes = await req.db.query(
      `SELECT att.*, s.section_name, c.class_name, u.full_name AS marked_by_teacher_name
       FROM attendance_sessions att
       JOIN sections s ON att.section_id = s.id
       JOIN classes c ON s.class_id = c.id
       LEFT JOIN teachers t ON att.marked_by = t.id
       LEFT JOIN users u ON t.user_id = u.id
       WHERE att.id = $1`,
      [id]
    );

    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Attendance session not found.' });
    }

    const session = sessionRes.rows[0];

    const recordsRes = await req.db.query(
      `SELECT ar.id, ar.student_id, ar.status, ar.remarks, ar.updated_at,
              st.full_name AS student_name, st.admission_number, se.roll_number
       FROM attendance_records ar
       JOIN students st ON ar.student_id = st.id
       LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.section_id = $1 AND se.status = 'ACTIVE'
       WHERE ar.session_id = $2
       ORDER BY se.roll_number ASC, st.full_name ASC`,
      [session.section_id, id]
    );

    res.json({
      success: true,
      session,
      records: recordsRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function markAttendance(req, res, next) {
  await ensureAttendanceSchema(req.db);
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const {
      sectionId,
      date,
      periodNumber = 0,
      subjectId: inputSubjectId = null,
      timetableEntryId: inputTimetableEntryId = null,
      sessionStatus = 'CONDUCTED',
      records,
    } = req.body;

    if (!sectionId || !date || !Array.isArray(records) || records.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'sectionId, date, and a non-empty records array are required.',
      });
    }

    // Resolve teacher ID
    let teacherId = null;
    if (req.user.role === 'TEACHER') {
      const tRes = await client.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      if (tRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(403).json({ success: false, message: 'Teacher profile not found for user.' });
      }
      teacherId = tRes.rows[0].id;

      // Verify teacher has assignment for this section or is class teacher
      const authAssignment = await client.query(
        `SELECT 1 FROM teacher_assignments WHERE teacher_id = $1 AND section_id = $2
         UNION
         SELECT 1 FROM sections WHERE id = $2 AND (class_teacher_id = $1 OR co_class_teacher_id = $1)`,
        [teacherId, sectionId]
      );
      if (authAssignment.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to mark attendance for this section.',
        });
      }
    } else {
      // If admin/principal marks, pick class teacher or primary teacher
      const secRes = await client.query('SELECT class_teacher_id FROM sections WHERE id = $1', [sectionId]);
      teacherId = secRes.rows[0]?.class_teacher_id;
      if (!teacherId) {
        const anyTeacher = await client.query('SELECT id FROM teachers LIMIT 1');
        teacherId = anyTeacher.rows[0]?.id;
      }
    }

    if (!teacherId) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'No teacher found to assign as session recorder.',
      });
    }

    // Resolve calendar day_order / working_day_code & matching timetable subject/entry
    const calRes = await client.query(
      `SELECT day_order, working_day_count FROM academic_calendar WHERE calendar_date = $1 LIMIT 1`,
      [date]
    );
    const dayOrder = calRes.rows[0]?.day_order || null;
    const workingDayCode = calRes.rows[0]?.working_day_count || null;

    let resolvedSubjectId = inputSubjectId || null;
    let resolvedTimetableEntryId = inputTimetableEntryId || null;
    if ((!resolvedSubjectId || !resolvedTimetableEntryId) && dayOrder && Number(periodNumber) > 0) {
      const slotRes = await client.query(
        `SELECT te.id AS timetable_entry_id, ta.subject_id
         FROM timetable_entries te
         JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
         WHERE ta.section_id = $1 AND te.day_order = $2 AND te.period_number = $3
         LIMIT 1`,
        [sectionId, dayOrder, periodNumber]
      );
      if (slotRes.rows.length > 0) {
        resolvedTimetableEntryId = resolvedTimetableEntryId || slotRes.rows[0].timetable_entry_id;
        resolvedSubjectId = resolvedSubjectId || slotRes.rows[0].subject_id;
      }
    }

    const validSessionStatus = ['SCHEDULED', 'CONDUCTED', 'CANCELLED', 'NOT_MARKED'].includes(String(sessionStatus).toUpperCase())
      ? String(sessionStatus).toUpperCase()
      : 'CONDUCTED';

    // Check existing session to maintain correction audit trail
    const existingSessRes = await client.query(
      `SELECT id, session_status FROM attendance_sessions WHERE section_id = $1 AND attendance_date = $2 AND period_number = $3 LIMIT 1`,
      [sectionId, date, periodNumber]
    );
    const isCorrection = existingSessRes.rows.length > 0;

    // Upsert session (MySQL & PostgreSQL compatible)
    let session;
    if (isCorrection) {
      const existingId = existingSessRes.rows[0].id;
      const updRes = await client.query(
        `UPDATE attendance_sessions
         SET marked_by = $1,
             subject_id = COALESCE($2, subject_id),
             teacher_id = COALESCE($1, teacher_id),
             timetable_entry_id = COALESCE($3, timetable_entry_id),
             day_order = COALESCE($4, day_order),
             working_day_code = COALESCE($5, working_day_code),
             session_status = $6,
             updated_at = NOW(),
             updated_by = $7
         WHERE id = $8
         RETURNING id, section_id, attendance_date, period_number, session_status`,
        [teacherId, resolvedSubjectId, resolvedTimetableEntryId, dayOrder, workingDayCode, validSessionStatus, req.user?.id || null, existingId]
      );
      session = updRes.rows[0];
    } else {
      const newSessionId = randomUUID();
      const insRes = await client.query(
        `INSERT INTO attendance_sessions (id, section_id, attendance_date, period_number, marked_by, subject_id, teacher_id, timetable_entry_id, day_order, working_day_code, session_status, created_at, updated_at, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6, $5, $7, $8, $9, $10, NOW(), NOW(), $11)
         RETURNING id, section_id, attendance_date, period_number, session_status`,
        [newSessionId, sectionId, date, periodNumber, teacherId, resolvedSubjectId, resolvedTimetableEntryId, dayOrder, workingDayCode, validSessionStatus, req.user?.id || null]
      );
      session = insRes.rows[0];
    }

    const previousRecordsMap = new Map();
    if (isCorrection) {
      const prevRes = await client.query(
        `SELECT student_id, status FROM attendance_records WHERE session_id = $1`,
        [session.id]
      );
      prevRes.rows.forEach((r) => previousRecordsMap.set(r.student_id, r.status));
    }

    const changes = [];
    // Upsert attendance records
    for (const record of records) {
      const { studentId, status = 'PRESENT', remarks = null } = record;
      if (!studentId) continue;

      const normalizedStatus = status === 'OD' ? 'ON_LEAVE' : status;
      const validStatus = ['PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE'].includes(normalizedStatus)
        ? normalizedStatus
        : 'PRESENT';
      const resolvedRemarks = remarks || (status === 'OD' ? 'On Duty (OD)' : null);

      const prevStatus = previousRecordsMap.get(studentId);
      if (prevStatus && prevStatus !== validStatus) {
        changes.push({ studentId, from: prevStatus, to: validStatus });
      }

      if (previousRecordsMap.has(studentId)) {
        await client.query(
          `UPDATE attendance_records
           SET status = $1, remarks = $2, updated_at = NOW()
           WHERE session_id = $3 AND student_id = $4`,
          [validStatus, resolvedRemarks, session.id, studentId]
        );
      } else {
        await client.query(
          `INSERT INTO attendance_records (id, session_id, student_id, status, remarks, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [randomUUID(), session.id, studentId, validStatus, resolvedRemarks]
        );
      }
    }

    await recordAttendanceAudit(client, {
      userId: req.user?.id,
      action: isCorrection ? 'ATTENDANCE_CORRECTION' : 'ATTENDANCE_MARKED',
      entityType: 'attendance_session',
      entityId: session.id,
      details: {
        sectionId,
        date,
        periodNumber,
        subjectId: resolvedSubjectId,
        dayOrder,
        workingDayCode,
        sessionStatus: validSessionStatus,
        savedCount: records.length,
        changedCount: changes.length,
        changes: changes.slice(0, 50),
      },
    });

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Attendance recorded successfully.',
      session,
      savedCount: records.length,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getAttendanceSummary(req, res, next) {
  try {
    const { sectionId, studentId, startDate, endDate } = req.query;

    if (studentId) {
      const resData = await req.db.query(
        `SELECT
           COUNT(ar.id) AS total_sessions,
           COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
           COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
           COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
         FROM attendance_records ar
         JOIN attendance_sessions s ON ar.session_id = s.id
         WHERE ar.student_id = $1
           AND ($2::date IS NULL OR s.attendance_date >= $2::date)
           AND ($3::date IS NULL OR s.attendance_date <= $3::date)`,
        [studentId, startDate || null, endDate || null]
      );
      const row = resData.rows[0];
      const total = parseInt(row.total_sessions, 10);
      const present = parseInt(row.present_count, 10);
      return res.json({
        success: true,
        summary: {
          totalSessions: total,
          present: present,
          absent: parseInt(row.absent_count, 10),
          late: parseInt(row.late_count, 10),
          percentage: total > 0 ? Math.round((present / total) * 100) : 100,
        },
      });
    }

    // Overview across school or section
    let query = `
      SELECT
        COUNT(DISTINCT s.id) AS total_sessions,
        COUNT(ar.id) AS total_records,
        COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
        COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
        COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM attendance_sessions s
      LEFT JOIN attendance_records ar ON s.id = ar.session_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (sectionId) {
      query += ` AND s.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (startDate && endDate) {
      query += ` AND s.attendance_date BETWEEN $${pIdx} AND $${pIdx + 1}`;
      params.push(startDate, endDate);
      pIdx += 2;
    }

    const result = await req.db.query(query, params);
    const row = result.rows[0];
    const totalRecords = parseInt(row.total_records, 10);
    const presentRecords = parseInt(row.present_count, 10);

    res.json({
      success: true,
      summary: {
        totalSessions: parseInt(row.total_sessions, 10),
        totalRecords,
        present: presentRecords,
        absent: parseInt(row.absent_count, 10),
        late: parseInt(row.late_count, 10),
        overallPercentage: totalRecords > 0 ? Math.round((presentRecords / totalRecords) * 100) : 100,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyAttendance(req, res, next) {
  try {
    let studentId = req.user?.studentId;

    // Fallback if studentId not in token
    if (!studentId && req.user?.id) {
      const sRes = await req.db.query(
        'SELECT id FROM students WHERE user_id = $1 OR LOWER(admission_number) = LOWER(SPLIT_PART($2, \'@\', 1)) LIMIT 1',
        [req.user.id, req.user.email]
      );
      studentId = sRes.rows[0]?.id;
    }

    if (!studentId) {
      return res.status(404).json({
        success: false,
        message: 'No student profile associated with this account.',
      });
    }

    const { startDate, endDate } = req.query;

    // 1. Overall stats
    const statsRes = await req.db.query(`
      SELECT
        COUNT(ar.id) AS total_sessions,
        COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
        COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
        COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM attendance_records ar
      JOIN attendance_sessions s ON ar.session_id = s.id
      WHERE ar.student_id = $1
        AND ($2::date IS NULL OR s.attendance_date >= $2::date)
        AND ($3::date IS NULL OR s.attendance_date <= $3::date)
    `, [studentId, startDate || null, endDate || null]);

    const stats = statsRes.rows[0];
    const totalSessions = parseInt(stats.total_sessions, 10) || 0;
    const present = parseInt(stats.present_count, 10) || 0;
    const absent = parseInt(stats.absent_count, 10) || 0;
    const late = parseInt(stats.late_count, 10) || 0;
    const percentage = totalSessions > 0 ? Number(((present / totalSessions) * 100).toFixed(1)) : 0.0;

    // 2. Subject-wise breakdown for Section E
    const subjectRes = await req.db.query(`
      SELECT s.id, s.subject_code, s.subject_name, u.full_name AS teacher_name,
             COUNT(ar.id) AS total_conducted,
             COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS attended,
             COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS missed,
             COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late
      FROM subjects s
      JOIN teacher_assignments ta ON s.id = ta.subject_id
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      JOIN student_enrollments se ON se.section_id = ta.section_id AND se.student_id = $1
      LEFT JOIN attendance_sessions att ON att.section_id = ta.section_id AND att.period_number > 0
      LEFT JOIN attendance_records ar ON ar.session_id = att.id AND ar.student_id = $1
      GROUP BY s.id, s.subject_code, s.subject_name, u.full_name
      ORDER BY s.subject_code ASC
    `, [studentId]);

    const subjectWise = subjectRes.rows.map(sub => {
      const conducted = parseInt(sub.total_conducted, 10) || 0;
      const att = parseInt(sub.attended, 10) || 0;
      const pct = conducted > 0 ? Number(((att / conducted) * 100).toFixed(1)) : 0.0;
      return {
        ...sub,
        total_conducted: conducted,
        attended: att,
        missed: parseInt(sub.missed, 10) || 0,
        late: parseInt(sub.late, 10) || 0,
        percentage: pct,
        status: pct >= 85 ? 'GOOD' : pct >= 75 ? 'WARNING' : 'LOW',
      };
    });

    // 3. Chronological logs (latest 60)
    const logRes = await req.db.query(`
      SELECT ar.id, to_char(att.attendance_date, 'YYYY-MM-DD') AS attendance_date,
             att.period_number, ar.status, ar.remarks,
             s.section_name, c.class_name
      FROM attendance_records ar
      JOIN attendance_sessions att ON ar.session_id = att.id
      JOIN sections s ON att.section_id = s.id
      JOIN classes c ON s.class_id = c.id
      WHERE ar.student_id = $1
      ORDER BY att.attendance_date DESC, att.period_number DESC
      LIMIT 60
    `, [studentId]);

    // 4. Daily attendance status map for calendar view
    const dailyRes = await req.db.query(`
      SELECT to_char(att.attendance_date, 'YYYY-MM-DD') AS attendance_date,
             COUNT(ar.id) AS total_periods,
             COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
             COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
             COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM attendance_records ar
      JOIN attendance_sessions att ON ar.session_id = att.id
      WHERE ar.student_id = $1
      GROUP BY att.attendance_date
      ORDER BY att.attendance_date DESC
    `, [studentId]);

    const dailyAttendance = dailyRes.rows.map(row => {
      const total = parseInt(row.total_periods, 10);
      const pres = parseInt(row.present_count, 10);
      const abs = parseInt(row.absent_count, 10);
      const lat = parseInt(row.late_count, 10);
      let status = 'PRESENT';
      if (abs > 0 && pres === 0) {
        status = 'ABSENT';
      } else if (abs > 0 && pres > 0) {
        status = 'PARTIAL';
      } else if (lat > 0 && pres === 0) {
        status = 'LATE';
      }
      return {
        date: row.attendance_date,
        totalPeriods: total,
        presentCount: pres,
        absentCount: abs,
        lateCount: lat,
        status,
      };
    });

    // 5. Institutional academic calendar (all days with working day count, day order, holidays, activity)
    const calRes = await req.db.query(`
      SELECT to_char(calendar_date, 'YYYY-MM-DD') AS calendar_date,
             day_name,
             is_working_day,
             is_holiday,
             working_day_count,
             day_order,
             activity
      FROM academic_calendar
      ORDER BY calendar_date ASC
    `);
    const academicCalendar = calRes.rows.map(c => ({
      date: c.calendar_date,
      dayName: c.day_name,
      isWorkingDay: !!c.is_working_day,
      isHoliday: !!c.is_holiday,
      workingDayCount: c.working_day_count,
      dayOrder: c.day_order,
      activity: c.activity || (c.is_holiday ? 'Holiday' : (c.working_day_count ? `Working Day ${c.working_day_count}` : 'Instructional Day')),
    }));

    const holidays = academicCalendar
      .filter(c => c.isHoliday || !c.isWorkingDay)
      .map(h => ({
        date: h.date,
        activity: h.activity,
        dayName: h.dayName,
        isHoliday: true,
      }));

    // 6. Student profile info
    const studRes = await req.db.query(`
      SELECT s.id, s.admission_number, s.full_name, se.roll_number,
             c.class_name, sec.section_name
      FROM students s
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      WHERE s.id = $1
      LIMIT 1
    `, [studentId]);
    const studentInfo = studRes.rows[0] || {};

    res.json({
      success: true,
      student: studentInfo,
      summary: {
        totalSessions,
        present,
        absent,
        late,
        percentage,
        isEligibleForExams: percentage >= 75.0,
        minRequired: 75.0,
      },
      overall: {
        total: totalSessions,
        present,
        absent,
        late,
        percentage,
        isEligible: percentage >= 75.0,
      },
      subjectWise,
      dailyAttendance,
      holidays,
      academicCalendar,
      records: logRes.rows,
      recentRecords: logRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function dispatchSms(req, res, next) {
  try {
    const {
      studentId,
      recipientPhone,
      recipientName,
      messageText,
      channel = 'GENERAL_GATEWAY',
      sessionId = null,
      periodNumber = null,
    } = req.body;

    if (!recipientPhone || !messageText) {
      return res.status(400).json({
        success: false,
        message: 'recipientPhone and messageText are required.',
      });
    }

    const { notifyEnabled, fallbackSmsNumber } = getAppConfig();
    const targetPhone = notifyEnabled ? recipientPhone : fallbackSmsNumber;
    const cleanPhone = String(targetPhone).replace(/[^0-9+]/g, '');
    const userId = req.user?.id || null;
    const dispatchRef = `SMS-${cleanPhone.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

    const gatewayReceipt = {
      dispatchId: dispatchRef,
      provider: 'LyticLearn Universal SMS Dispatch Gateway',
      channel,
      recipientPhone: cleanPhone,
      recipientName: recipientName || null,
      status: 'DELIVERED',
      dispatchedAt: new Date().toISOString(),
    };

    const insertRes = await req.db.query(
      `INSERT INTO sms_dispatches (
        id, student_id, recipient_phone, recipient_name, message_text,
        status, delivery_channel, gateway_response, session_id,
        period_number, dispatched_by, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
      RETURNING *`,
      [
        randomUUID(),
        studentId || null,
        cleanPhone,
        recipientName || null,
        messageText,
        'DISPATCHED',
        channel,
        JSON.stringify(gatewayReceipt),
        sessionId || null,
        periodNumber || null,
        userId,
      ]
    );

    // Update attendance record remarks if session and student exist
    if (studentId && sessionId) {
      await req.db.query(
        `UPDATE attendance_records
         SET remarks = $1, updated_at = NOW()
         WHERE session_id = $2 AND student_id = $3`,
        [`ABSENT - SMS Dispatched to ${cleanPhone} [Ref: ${dispatchRef}]`, sessionId, studentId]
      );
    }

    // Record system notification only when live parent notification is enabled
    if (notifyEnabled && studentId) {
      try {
        const parentRes = await req.db.query(
          `SELECT p.user_id 
           FROM parent_students ps 
           JOIN parents p ON ps.parent_id = p.id 
           JOIN users u ON p.user_id = u.id 
           WHERE ps.student_id = $1
           LIMIT 1`,
          [studentId]
        );
        if (parentRes.rows.length > 0 && parentRes.rows[0].user_id) {
          await req.db.query(
            `INSERT INTO notifications (id, user_id, title, message, notification_type, reference_type, reference_id, created_at)
             VALUES ($1, $2, $3, $4, 'ATTENDANCE_ABSENT_SMS', 'ATTENDANCE', $5, NOW())`,
            [
              randomUUID(),
              parentRes.rows[0].user_id,
              'Attendance Notice: Marked Absent',
              messageText,
              sessionId || null,
            ]
          );
        }
      } catch (notifErr) {
        console.error('Notification insertion error:', notifErr.message);
      }
    }

    res.json({
      success: true,
      message: `Message successfully dispatched to ${cleanPhone}.`,
      dispatchId: dispatchRef,
      status: 'DELIVERED',
      record: insertRes.rows[0],
      receipt: gatewayReceipt,
    });
  } catch (err) {
    next(err);
  }
}

async function dispatchBatchSms(req, res, next) {
  try {
    const { messages = [], sessionId = null, periodNumber = null } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, message: 'Non-empty messages array is required.' });
    }

    const { notifyEnabled, fallbackSmsNumber } = getAppConfig();
    const userId = req.user?.id || null;
    const results = [];

    for (const item of messages) {
      const { studentId, recipientPhone, recipientName, messageText, channel = 'GENERAL_GATEWAY' } = item;
      if (!messageText) continue;
      const targetPhone = notifyEnabled ? recipientPhone : fallbackSmsNumber;
      if (!targetPhone) continue;

      const cleanPhone = String(targetPhone).replace(/[^0-9+]/g, '');
      const dispatchRef = `SMS-${cleanPhone.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

      const gatewayReceipt = {
        dispatchId: dispatchRef,
        provider: 'LyticLearn Universal SMS Dispatch Gateway',
        channel,
        recipientPhone: cleanPhone,
        recipientName: recipientName || null,
        status: 'DELIVERED',
        dispatchedAt: new Date().toISOString(),
      };

      const insertRes = await req.db.query(
        `INSERT INTO sms_dispatches (
          id, student_id, recipient_phone, recipient_name, message_text,
          status, delivery_channel, gateway_response, session_id,
          period_number, dispatched_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
        RETURNING *`,
        [
          randomUUID(),
          studentId || null,
          cleanPhone,
          recipientName || null,
          messageText,
          'DISPATCHED',
          channel,
          JSON.stringify(gatewayReceipt),
          sessionId || null,
          periodNumber || null,
          userId,
        ]
      );

      if (studentId && sessionId) {
        await req.db.query(
          `UPDATE attendance_records
           SET remarks = $1, updated_at = NOW()
           WHERE session_id = $2 AND student_id = $3`,
          [`ABSENT - SMS Dispatched to ${cleanPhone} [Ref: ${dispatchRef}]`, sessionId, studentId]
        );
      }

      results.push({
        studentId,
        recipientPhone: cleanPhone,
        dispatchId: dispatchRef,
        status: 'DELIVERED',
      });
    }

    res.json({
      success: true,
      message: `Successfully dispatched ${results.length} parent messages.`,
      dispatchedCount: results.length,
      dispatches: results,
    });
  } catch (err) {
    next(err);
  }
}

async function getSmsDispatches(req, res, next) {
  try {
    const { search, limit = 50, page = 1, studentId } = req.query;
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limitNum;

    let query = `
      SELECT sd.id, sd.student_id, sd.recipient_phone, sd.recipient_name,
             sd.message_text, sd.status, sd.delivery_channel, sd.period_number,
             sd.gateway_response, sd.created_at,
             s.full_name AS student_name, s.admission_number,
             c.class_name, sec.section_name,
             u.full_name AS dispatched_by_name
      FROM sms_dispatches sd
      LEFT JOIN students s ON sd.student_id = s.id
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN users u ON sd.dispatched_by = u.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (studentId) {
      query += ` AND sd.student_id = $${pIdx}`;
      params.push(studentId);
      pIdx++;
    }

    if (search) {
      query += ` AND (
        sd.recipient_phone ILIKE $${pIdx} OR 
        sd.recipient_name ILIKE $${pIdx} OR 
        s.full_name ILIKE $${pIdx} OR 
        s.admission_number ILIKE $${pIdx} OR 
        sd.message_text ILIKE $${pIdx}
      )`;
      params.push(`%${search.trim()}%`);
      pIdx++;
    }

    query += ` ORDER BY sd.created_at DESC LIMIT $${pIdx} OFFSET $${pIdx + 1}`;
    params.push(limitNum, offset);

    const result = await req.db.query(query, params);

    res.json({
      success: true,
      dispatches: result.rows,
      count: result.rows.length,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Exports Attendance CSV Report based on:
 * - Date Range (startDate to endDate)
 * - Class / Section filter
 * - Report Type: 'FULL' | 'ABSENTEES' | 'SHORTAGE'
 */
async function exportAttendanceCSV(req, res, next) {
  try {
    const {
      startDate = '2026-06-01',
      endDate = new Date().toISOString().split('T')[0],
      sectionId = 'ALL',
      classId = 'ALL',
      type = 'FULL',
    } = req.query;

    const reportType = (type || 'FULL').toUpperCase();

    const toCsvRow = (arr) =>
      arr.map(val => {
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',');

    let csvContent = '\uFEFF'; // UTF-8 BOM
    let filename = `Attendance_${reportType}_${startDate}_to_${endDate}.csv`;

    if (reportType === 'ABSENTEES') {
      let query = `
        SELECT ar.id, to_char(sess.attendance_date, 'YYYY-MM-DD') AS attendance_date, sess.period_number,
               st.admission_number, st.full_name, COALESCE(se.roll_number, '01') as roll_number,
               c.class_name, sec.section_name,
               ar.status, ar.remarks,
               st.emergency_contact as parent_phone
        FROM attendance_records ar
        JOIN attendance_sessions sess ON ar.session_id = sess.id
        JOIN students st ON ar.student_id = st.id
        LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
        LEFT JOIN sections sec ON se.section_id = sec.id
        LEFT JOIN classes c ON se.class_id = c.id
        WHERE ar.status = 'ABSENT'
          AND sess.attendance_date BETWEEN $1 AND $2
      `;
      const params = [startDate, endDate];
      let pIdx = 3;

      if (sectionId && sectionId !== 'ALL') {
        query += ` AND (sess.section_id = $${pIdx} OR se.section_id = $${pIdx})`;
        params.push(sectionId);
        pIdx++;
      } else if (classId && classId !== 'ALL') {
        query += ` AND (c.id = $${pIdx} OR se.class_id = $${pIdx})`;
        params.push(classId);
        pIdx++;
      }

      query += ` ORDER BY sess.attendance_date DESC, sess.period_number ASC, st.admission_number ASC`;

      const result = await req.db.query(query, params);

      const headers = [
        'S.No',
        'Date',
        'Period',
        'Roll No',
        'Register / Admission No',
        'Student Name',
        'Class',
        'Section',
        'Status',
        'Remarks',
        'Parent Contact Phone',
      ];
      csvContent += toCsvRow(headers) + '\r\n';

      result.rows.forEach((r, idx) => {
        const periodStr = r.period_number === 0 ? 'Full Day' : `Period ${r.period_number}`;
        const row = [
          idx + 1,
          r.attendance_date,
          periodStr,
          r.roll_number,
          r.admission_number,
          r.full_name,
          r.class_name || '',
          r.section_name || '',
          r.status,
          r.remarks || '',
          r.parent_phone || '',
        ];
        csvContent += toCsvRow(row) + '\r\n';
      });

    } else if (reportType === 'SHORTAGE') {
      let query = `
        SELECT st.id, st.admission_number, st.full_name, COALESCE(se.roll_number, '01') as roll_number,
               c.class_name, sec.section_name,
               COUNT(ar.id) as total_sessions,
               COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) as present_count,
               COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) as absent_count,
               COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) as late_count,
               st.emergency_contact as parent_phone
        FROM students st
        JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
        JOIN sections sec ON se.section_id = sec.id
        JOIN classes c ON se.class_id = c.id
        JOIN attendance_records ar ON st.id = ar.student_id
        JOIN attendance_sessions sess ON ar.session_id = sess.id
        WHERE sess.attendance_date BETWEEN $1 AND $2
      `;
      const params = [startDate, endDate];
      let pIdx = 3;

      if (sectionId && sectionId !== 'ALL') {
        query += ` AND (sess.section_id = $${pIdx} OR se.section_id = $${pIdx})`;
        params.push(sectionId);
        pIdx++;
      } else if (classId && classId !== 'ALL') {
        query += ` AND (c.id = $${pIdx} OR se.class_id = $${pIdx})`;
        params.push(classId);
        pIdx++;
      }

      query += `
        GROUP BY st.id, st.admission_number, st.full_name, se.roll_number, c.class_name, sec.section_name, st.emergency_contact
        HAVING total_sessions > 0 AND (COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) * 100.0 / COUNT(ar.id)) < 75.0
        ORDER BY (COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) * 100.0 / COUNT(ar.id)) ASC, c.class_name, sec.section_name
      `;

      const result = await req.db.query(query, params);

      const headers = [
        'S.No',
        'Roll No',
        'Register / Admission No',
        'Student Name',
        'Class',
        'Section',
        'Total Conducted Sessions',
        'Attended Sessions',
        'Absent Sessions',
        'Current Attendance (%)',
        'Shortage Deficit (%)',
        'Sessions Needed to Reach 75%',
        'Autonomous Status Recommendation',
        'Parent Contact Phone',
      ];
      csvContent += toCsvRow(headers) + '\r\n';

      result.rows.forEach((r, idx) => {
        const total = parseInt(r.total_sessions, 10) || 0;
        const present = parseInt(r.present_count, 10) || 0;
        const absent = parseInt(r.absent_count, 10) || 0;
        const pctNum = total > 0 ? Math.round((present * 100.0 / total) * 10) / 10 : 0.0;
        const deficit = Math.max(0, 75.0 - pctNum).toFixed(1);
        const needed = Math.max(1, Math.ceil((0.75 * total - present) / 0.25));
        const reco = pctNum >= 65.0
          ? 'CONDONATION ELIGIBLE (Subject to Dean / Medical Review)'
          : 'DETAINED (Not Permitted for Autonomous Examinations)';

        const row = [
          idx + 1,
          r.roll_number,
          r.admission_number,
          r.full_name,
          r.class_name || '',
          r.section_name || '',
          total,
          present,
          absent,
          `${pctNum}%`,
          `-${deficit}%`,
          needed,
          reco,
          r.parent_phone || '',
        ];
        csvContent += toCsvRow(row) + '\r\n';
      });

    } else {
      // FULL REPORT
      let query = `
        SELECT st.id, st.admission_number, st.full_name, COALESCE(se.roll_number, '01') as roll_number,
               c.class_name, sec.section_name,
               COUNT(ar.id) as total_sessions,
               COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) as present_count,
               COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) as absent_count,
               COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) as late_count,
               st.emergency_contact as parent_phone
        FROM students st
        JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
        JOIN sections sec ON se.section_id = sec.id
        JOIN classes c ON se.class_id = c.id
        LEFT JOIN attendance_sessions sess ON sess.section_id = sec.id AND sess.attendance_date BETWEEN $1 AND $2
        LEFT JOIN attendance_records ar ON ar.session_id = sess.id AND ar.student_id = st.id
        WHERE 1=1
      `;
      const params = [startDate, endDate];
      let pIdx = 3;

      if (sectionId && sectionId !== 'ALL') {
        query += ` AND se.section_id = $${pIdx}`;
        params.push(sectionId);
        pIdx++;
      } else if (classId && classId !== 'ALL') {
        query += ` AND se.class_id = $${pIdx}`;
        params.push(classId);
        pIdx++;
      }

      query += `
        GROUP BY st.id, st.admission_number, st.full_name, se.roll_number, c.class_name, sec.section_name, st.emergency_contact
        ORDER BY c.class_name, sec.section_name, CAST(se.roll_number AS UNSIGNED) ASC, st.full_name ASC
      `;

      const result = await req.db.query(query, params);

      const headers = [
        'S.No',
        'Roll No',
        'Register / Admission No',
        'Student Name',
        'Class',
        'Section',
        'Total Sessions',
        'Present Sessions',
        'Absent Sessions',
        'On Duty / Late',
        'Attendance Rate (%)',
        'Autonomous Exam Eligibility (75% Threshold)',
        'Parent Contact Phone',
      ];
      csvContent += toCsvRow(headers) + '\r\n';

      result.rows.forEach((r, idx) => {
        const total = parseInt(r.total_sessions, 10) || 0;
        const present = parseInt(r.present_count, 10) || 0;
        const absent = parseInt(r.absent_count, 10) || 0;
        const late = parseInt(r.late_count, 10) || 0;

        let pctNum = 100.0;
        let statusStr = 'ELIGIBLE (>=75%)';

        if (total > 0) {
          pctNum = Math.round((present * 100.0 / total) * 10) / 10;
          statusStr = pctNum >= 75.0 ? 'ELIGIBLE (>=75%)' : 'ATTENDANCE SHORTAGE (<75%)';
        } else {
          statusStr = 'NO SESSIONS CONDUCTED';
        }

        const row = [
          idx + 1,
          r.roll_number,
          r.admission_number,
          r.full_name,
          r.class_name || '',
          r.section_name || '',
          total,
          present,
          absent,
          late,
          total > 0 ? `${pctNum}%` : 'N/A',
          statusStr,
          r.parent_phone || '',
        ];
        csvContent += toCsvRow(row) + '\r\n';
      });
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
}

async function getScheduledSlots(req, res, next) {
  try {
    const { date, sectionId } = req.query;
    const data = await getScheduledSlotsForDate(req.db, {
      date,
      sectionId: sectionId || null,
      user: req.user,
    });
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function updateSessionStatus(req, res, next) {
  try {
    await ensureAttendanceSchema(req.db);
    const { id } = req.params;
    const { sessionStatus, reason = null } = req.body;
    const nextStatus = String(sessionStatus || '').toUpperCase();
    if (!['SCHEDULED', 'CONDUCTED', 'CANCELLED', 'NOT_MARKED'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid sessionStatus.' });
    }

    const existing = await req.db.query(`SELECT id, session_status FROM attendance_sessions WHERE id = $1 LIMIT 1`, [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Attendance session not found.' });
    }
    const prevStatus = existing.rows[0].session_status;

    await req.db.query(
      `UPDATE attendance_sessions SET session_status = $1, updated_at = NOW(), updated_by = $2 WHERE id = $3`,
      [nextStatus, req.user?.id || null, id]
    );

    await recordAttendanceAudit(req.db, {
      userId: req.user?.id,
      action: 'ATTENDANCE_SESSION_STATUS_UPDATED',
      entityType: 'attendance_session',
      entityId: id,
      details: { previousStatus: prevStatus, newStatus: nextStatus, reason },
    });

    res.json({ success: true, message: `Session marked as ${nextStatus}.`, sessionStatus: nextStatus });
  } catch (err) {
    next(err);
  }
}

async function getAttendanceAuditLogs(req, res, next) {
  try {
    const resLogs = await req.db.query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.details,
              to_char(al.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       WHERE al.entity_type = 'attendance_session'
       ORDER BY al.created_at DESC
       LIMIT 50`
    );
    res.json({ success: true, logs: resLogs.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSessions,
  getSessionDetails,
  markAttendance,
  getAttendanceSummary,
  getMyAttendance,
  dispatchSms,
  dispatchBatchSms,
  getSmsDispatches,
  exportAttendanceCSV,
  getScheduledSlots,
  updateSessionStatus,
  getAttendanceAuditLogs,
};
