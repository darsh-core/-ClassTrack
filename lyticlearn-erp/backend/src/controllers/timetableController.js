/**
 * Timetable Controller
 * Manages class and teacher schedules with Day Order support, Academic Calendar integration,
 * conflict detection, and live period attendance marking.
 */

async function getTimetable(req, res, next) {
  try {
    const { sectionId, teacherId, dayOfWeek, dayOrder, date } = req.query;

    let calendarInfo = null;
    let resolvedDayOrder = dayOrder || null;

    // 1. If date is provided, resolve from academic_calendar
    if (date) {
      const calRes = await req.db.query(
        `SELECT calendar_date, day_name, working_day_count, day_order, activity,
                is_working_day, is_holiday, is_exam_day
         FROM academic_calendar
         WHERE calendar_date = $1`,
        [date]
      );

      if (calRes.rows.length > 0) {
        calendarInfo = calRes.rows[0];
        if (calendarInfo.is_working_day && calendarInfo.day_order) {
          resolvedDayOrder = calendarInfo.day_order;
        } else {
          return res.json({
            success: true,
            calendarInfo,
            timetable: [],
            message: calendarInfo.activity || (calendarInfo.is_holiday ? 'Holiday' : 'Non-working day'),
          });
        }
      }
    }

    // 2. Build timetable query
    let query = `
      SELECT te.id, te.teacher_assignment_id, te.day_of_week, te.day_order, te.period_number,
             te.start_time, te.end_time, te.room_name,
             c.class_name, s.section_name, s.id AS section_id,
             sub.subject_name, sub.subject_code,
             u.full_name AS teacher_name, t.id AS teacher_id,
             att.id AS attendance_session_id,
             (att.id IS NOT NULL) AS is_marked,
             COUNT(ar.id) AS total_marked,
             COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
             COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
             COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM timetable_entries te
      JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
      JOIN sections s ON ta.section_id = s.id
      JOIN classes c ON ta.class_id = c.id
      JOIN subjects sub ON ta.subject_id = sub.id
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      LEFT JOIN attendance_sessions att ON att.section_id = ta.section_id 
        AND att.attendance_date = ${date ? '$DATE_PLACEHOLDER' : 'CURRENT_DATE'}
        AND att.period_number = te.period_number
      LEFT JOIN attendance_records ar ON att.id = ar.session_id
      WHERE 1=1
    `;

    const params = [];
    let pIdx = 1;

    if (date) {
      query = query.replace('$DATE_PLACEHOLDER', `$${pIdx}`);
      params.push(date);
      pIdx++;
    }

    let targetSectionId = sectionId;
    if (!targetSectionId && req.user?.role === 'STUDENT') {
      targetSectionId = req.user.sectionId;
      if (!targetSectionId) {
        const sRes = await req.db.query(
          'SELECT section_id FROM student_enrollments WHERE student_id = $1 AND status = \'ACTIVE\' LIMIT 1',
          [req.user.studentId]
        );
        targetSectionId = sRes.rows[0]?.section_id;
      }
    }

    if (targetSectionId) {
      query += ` AND ta.section_id = $${pIdx}`;
      params.push(targetSectionId);
      pIdx++;
    }

    if (teacherId) {
      query += ` AND ta.teacher_id = $${pIdx}`;
      params.push(teacherId);
      pIdx++;
    }

    if (resolvedDayOrder) {
      query += ` AND te.day_order = $${pIdx}`;
      params.push(resolvedDayOrder);
      pIdx++;
    } else if (dayOfWeek) {
      query += ` AND te.day_of_week = $${pIdx}`;
      params.push(parseInt(dayOfWeek, 10));
      pIdx++;
    }

    query += `
      GROUP BY te.id, te.teacher_assignment_id, te.day_of_week, te.day_order, te.period_number,
               te.start_time, te.end_time, te.room_name,
               c.class_name, s.section_name, s.id,
               sub.subject_name, sub.subject_code,
               u.full_name, t.id, att.id
      ORDER BY te.day_of_week ASC, te.period_number ASC, te.start_time ASC
    `;

    const result = await req.db.query(query, params);

    // Also get today's calendar info if not requested for specific date
    if (!calendarInfo) {
      const todayCal = await req.db.query(
        `SELECT calendar_date, day_name, working_day_count, day_order, activity,
                is_working_day, is_holiday, is_exam_day
         FROM academic_calendar
         WHERE calendar_date = CURRENT_DATE`
      );
      if (todayCal.rows.length > 0) {
        calendarInfo = todayCal.rows[0];
      }
    }

    res.json({
      success: true,
      calendarInfo,
      resolvedDayOrder,
      timetable: result.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function markPeriodAttendance(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const {
      sectionId,
      date,
      periodNumber,
      teacherId: inputTeacherId,
      records,
      defaultStatus = 'PRESENT',
      absentees = [],
      lates = [],
    } = req.body;

    if (!sectionId || !date || periodNumber === undefined) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'sectionId, date, and periodNumber are required.',
      });
    }

    // Resolve marking teacher
    let teacherId = inputTeacherId;
    if (!teacherId) {
      if (req.user && (req.user.role === 'TEACHER' || req.user.role === 'HOD')) {
        const tRes = await client.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        if (tRes.rows.length > 0) teacherId = tRes.rows[0].id;
      }
    }

    if (!teacherId) {
      // Find teacher assigned for this period or class teacher
      const assignRes = await client.query(
        `SELECT ta.teacher_id
         FROM timetable_entries te
         JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
         WHERE ta.section_id = $1 AND te.period_number = $2
         LIMIT 1`,
        [sectionId, periodNumber]
      );
      if (assignRes.rows.length > 0) {
        teacherId = assignRes.rows[0].teacher_id;
      } else {
        const secRes = await client.query('SELECT class_teacher_id FROM sections WHERE id = $1', [sectionId]);
        teacherId = secRes.rows[0]?.class_teacher_id;
      }
    }

    if (!teacherId) {
      const anyTeacher = await client.query('SELECT id FROM teachers LIMIT 1');
      teacherId = anyTeacher.rows[0]?.id;
    }

    // Upsert session
    const sessionRes = await client.query(
      `INSERT INTO attendance_sessions (section_id, attendance_date, period_number, marked_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (section_id, attendance_date, period_number)
       DO UPDATE SET marked_by = EXCLUDED.marked_by
       RETURNING id, section_id, attendance_date, period_number`,
      [sectionId, date, periodNumber, teacherId]
    );
    const session = sessionRes.rows[0];

    // Build records list
    let finalRecords = records;
    if (!finalRecords || !Array.isArray(finalRecords) || finalRecords.length === 0) {
      // Fetch enrolled students for section
      const studRes = await client.query(
        `SELECT student_id FROM student_enrollments WHERE section_id = $1 AND status = 'ACTIVE'`,
        [sectionId]
      );
      finalRecords = studRes.rows.map((row) => {
        let status = defaultStatus;
        if (absentees.includes(row.student_id)) status = 'ABSENT';
        else if (lates.includes(row.student_id)) status = 'LATE';
        return { studentId: row.student_id, status };
      });
    }

    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    for (const r of finalRecords) {
      const status = ['PRESENT', 'ABSENT', 'LATE'].includes(r.status) ? r.status : 'PRESENT';
      if (status === 'PRESENT') presentCount++;
      else if (status === 'ABSENT') absentCount++;
      else if (status === 'LATE') lateCount++;

      await client.query(
        `INSERT INTO attendance_records (session_id, student_id, status, remarks, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (session_id, student_id)
         DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, updated_at = NOW()`,
        [session.id, r.studentId, status, r.remarks || null]
      );
    }

    await client.query('COMMIT');
    res.json({
      success: true,
      message: `Attendance marked successfully for Period ${periodNumber}.`,
      session: {
        id: session.id,
        sectionId,
        date,
        periodNumber,
        totalMarked: finalRecords.length,
        presentCount,
        absentCount,
        lateCount,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function createTimetableEntry(req, res, next) {
  try {
    const {
      teacherAssignmentId,
      dayOfWeek,
      dayOrder,
      periodNumber,
      startTime,
      endTime,
      roomName,
    } = req.body;

    if (!teacherAssignmentId || (!dayOfWeek && !dayOrder) || periodNumber === undefined || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'teacherAssignmentId, dayOfWeek/dayOrder, periodNumber, startTime, and endTime are required.',
      });
    }

    const romanMap = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' };
    const numMap = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5 };

    const resolvedDayNum = dayOfWeek ? parseInt(dayOfWeek, 10) : (numMap[dayOrder] || 1);
    const resolvedDayOrder = dayOrder || romanMap[resolvedDayNum] || 'I';

    // Fetch assignment details
    const assignRes = await req.db.query(
      `SELECT teacher_id, section_id FROM teacher_assignments WHERE id = $1`,
      [teacherAssignmentId]
    );

    if (assignRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Teacher assignment not found.' });
    }

    const { teacher_id, section_id } = assignRes.rows[0];

    // Conflict Check 1: Teacher conflict
    const teacherConflict = await req.db.query(
      `SELECT te.id, c.class_name, s.section_name
       FROM timetable_entries te
       JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
       JOIN classes c ON ta.class_id = c.id
       JOIN sections s ON ta.section_id = s.id
       WHERE ta.teacher_id = $1 AND te.day_of_week = $2 AND te.period_number = $3`,
      [teacher_id, resolvedDayNum, periodNumber]
    );

    if (teacherConflict.rows.length > 0) {
      const tc = teacherConflict.rows[0];
      return res.status(409).json({
        success: false,
        message: `Teacher already has a period assigned at this time in ${tc.class_name} - ${tc.section_name}.`,
      });
    }

    // Conflict Check 2: Section conflict
    const sectionConflict = await req.db.query(
      `SELECT te.id, sub.subject_name
       FROM timetable_entries te
       JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
       JOIN subjects sub ON ta.subject_id = sub.id
       WHERE ta.section_id = $1 AND te.day_of_week = $2 AND te.period_number = $3`,
      [section_id, resolvedDayNum, periodNumber]
    );

    if (sectionConflict.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: `This section already has a class assigned for period ${periodNumber} (${sectionConflict.rows[0].subject_name}).`,
      });
    }

    const insertRes = await req.db.query(
      `INSERT INTO timetable_entries
        (teacher_assignment_id, day_of_week, day_order, period_number, start_time, end_time, room_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [teacherAssignmentId, resolvedDayNum, resolvedDayOrder, periodNumber, startTime, endTime, roomName || null]
    );

    res.status(201).json({
      success: true,
      message: 'Timetable entry added successfully.',
      entry: insertRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTimetableEntry(req, res, next) {
  try {
    const { id } = req.params;
    await req.db.query('DELETE FROM timetable_entries WHERE id = $1', [id]);
    res.json({ success: true, message: 'Timetable entry deleted.' });
  } catch (err) {
    next(err);
  }
}

async function getFacultyDatedSchedules(req, res, next) {
  try {
    let teacherId = req.query.teacherId;
    if (!teacherId) {
      if (req.user?.role === 'TEACHER') {
        const tRes = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        teacherId = tRes.rows[0]?.id;
      } else {
        const firstT = await req.db.query('SELECT id FROM teachers ORDER BY id ASC LIMIT 1');
        teacherId = firstT.rows[0]?.id;
      }
    }

    const { date, month, sectionId, dayOrder, limit = 500 } = req.query;

    let query = `
      SELECT id, teacher_id, teacher_name, teacher_email, to_char(schedule_date, 'YYYY-MM-DD') AS schedule_date,
             weekday, working_day_code, day_order, period_roman, period_number,
             to_char(start_time, 'HH24:MI') as start_time, to_char(end_time, 'HH24:MI') as end_time,
             time_display, section_id, section_name, subject_id, subject_code, subject_name, room_name
      FROM faculty_dated_schedules
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (teacherId) {
      query += ` AND teacher_id = $${pIdx}`;
      params.push(teacherId);
      pIdx++;
    }

    if (date) {
      query += ` AND schedule_date = $${pIdx}`;
      params.push(date);
      pIdx++;
    }

    if (month) {
      query += ` AND to_char(schedule_date, 'YYYY-MM') = $${pIdx}`;
      params.push(month);
      pIdx++;
    }

    if (sectionId) {
      query += ` AND section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (dayOrder) {
      query += ` AND day_order = $${pIdx}`;
      params.push(dayOrder);
      pIdx++;
    }

    query += ` ORDER BY schedule_date ASC, period_number ASC LIMIT $${pIdx}`;
    params.push(parseInt(limit, 10));

    const result = await req.db.query(query, params);

    // Also get weekly Day Order breakdown for this teacher
    let weeklyGrid = [];
    if (teacherId) {
      const wgRes = await req.db.query(`
        SELECT day_order, period_roman, period_number, time_display,
               section_name, subject_code, subject_name, room_name
        FROM (
          SELECT DISTINCT day_order, period_roman, period_number, time_display,
                 section_name, subject_code, subject_name, room_name
          FROM faculty_dated_schedules
          WHERE teacher_id = $1
        ) sub
        ORDER BY 
          CASE day_order WHEN 'I' THEN 1 WHEN 'II' THEN 2 WHEN 'III' THEN 3 WHEN 'IV' THEN 4 WHEN 'V' THEN 5 ELSE 6 END,
          period_number ASC;
      `, [teacherId]);
      weeklyGrid = wgRes.rows;
    }

    res.json({
      success: true,
      teacherId,
      schedules: result.rows,
      weeklyGrid,
      totalCount: result.rows.length
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTimetable,
  getFacultyDatedSchedules,
  markPeriodAttendance,
  createTimetableEntry,
  deleteTimetableEntry,
};
