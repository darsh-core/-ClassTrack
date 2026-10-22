/**
 * Timetable Controller
 * Manages class and teacher schedules with conflict detection.
 */

async function getTimetable(req, res, next) {
  try {
    const { sectionId, teacherId, dayOfWeek } = req.query;

    let query = `
      SELECT te.id, te.teacher_assignment_id, te.day_of_week, te.period_number,
             te.start_time, te.end_time, te.room_name,
             c.class_name, s.section_name, s.id AS section_id,
             sub.subject_name, sub.subject_code,
             u.full_name AS teacher_name, t.id AS teacher_id
      FROM timetable_entries te
      JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
      JOIN sections s ON ta.section_id = s.id
      JOIN classes c ON ta.class_id = c.id
      JOIN subjects sub ON ta.subject_id = sub.id
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (sectionId) {
      query += ` AND ta.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (teacherId) {
      query += ` AND ta.teacher_id = $${pIdx}`;
      params.push(teacherId);
      pIdx++;
    }

    if (dayOfWeek) {
      query += ` AND te.day_of_week = $${pIdx}`;
      params.push(parseInt(dayOfWeek, 10));
      pIdx++;
    }

    query += ` ORDER BY te.day_of_week ASC, te.period_number ASC, te.start_time ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, timetable: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createTimetableEntry(req, res, next) {
  try {
    const {
      teacherAssignmentId,
      dayOfWeek,
      periodNumber,
      startTime,
      endTime,
      roomName,
    } = req.body;

    if (!teacherAssignmentId || !dayOfWeek || periodNumber === undefined || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'teacherAssignmentId, dayOfWeek, periodNumber, startTime, and endTime are required.',
      });
    }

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
      [teacher_id, dayOfWeek, periodNumber]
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
      [section_id, dayOfWeek, periodNumber]
    );

    if (sectionConflict.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: `This section already has a class assigned for period ${periodNumber} (${sectionConflict.rows[0].subject_name}).`,
      });
    }

    const insertRes = await req.db.query(
      `INSERT INTO timetable_entries
        (teacher_assignment_id, day_of_week, period_number, start_time, end_time, room_name)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [teacherAssignmentId, dayOfWeek, periodNumber, startTime, endTime, roomName || null]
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

module.exports = {
  getTimetable,
  createTimetableEntry,
  deleteTimetableEntry,
};
