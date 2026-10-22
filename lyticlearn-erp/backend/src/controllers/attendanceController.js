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
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { sectionId, date, periodNumber = 0, records } = req.body;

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
         SELECT 1 FROM sections WHERE id = $2 AND class_teacher_id = $1`,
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

    // Upsert attendance records
    for (const record of records) {
      const { studentId, status = 'PRESENT', remarks = null } = record;
      if (!studentId) continue;

      const validStatus = ['PRESENT', 'ABSENT', 'LATE'].includes(status) ? status : 'PRESENT';

      await client.query(
        `INSERT INTO attendance_records (session_id, student_id, status, remarks, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (session_id, student_id)
         DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, updated_at = NOW()`,
        [session.id, studentId, validStatus, remarks]
      );
    }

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

module.exports = {
  getSessions,
  getSessionDetails,
  markAttendance,
  getAttendanceSummary,
};
