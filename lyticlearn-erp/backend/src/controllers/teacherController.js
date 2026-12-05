const bcrypt = require('bcrypt');

/**
 * Teacher Controller
 * Manages teachers, profiles, and subject/section assignments.
 */

async function getTeachers(req, res, next) {
  try {
    const { department, search } = req.query;

    let query = `
      SELECT t.id, t.user_id, t.employee_number, t.department, t.joining_date, t.status,
             u.full_name, u.email, u.phone,
             COUNT(DISTINCT ta.id) AS assignments_count
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      LEFT JOIN teacher_assignments ta ON t.id = ta.teacher_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    // Requirement: "other faculty's details should not show in one teacher's login"
    if (req.user.role === 'TEACHER') {
      let tId = req.user.teacherId;
      if (!tId) {
        const tLookup = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        tId = tLookup.rows[0]?.id;
      }
      if (tId) {
        query += ` AND t.id = $${paramIndex}`;
        params.push(tId);
        paramIndex++;
      }
    }

    if (department) {
      query += ` AND t.department ILIKE $${paramIndex}`;
      params.push(`%${department.trim()}%`);
      paramIndex++;
    }

    if (search) {
      query += ` AND (u.full_name ILIKE $${paramIndex} OR t.employee_number ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`;
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    query += ` GROUP BY t.id, t.user_id, t.employee_number, t.department, t.joining_date, t.status, u.full_name, u.email, u.phone
               ORDER BY u.full_name ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, teachers: result.rows });
  } catch (err) {
    next(err);
  }
}

async function buildTeacherDossier(teacher, db) {
  // 1. Fetch assignments with section student counts
  const assignmentsRes = await db.query(
    `SELECT ta.id, ta.teacher_id, ta.class_id, ta.section_id, ta.subject_id, ta.academic_year_id,
            c.class_name, s.section_name, sub.subject_name, sub.subject_code, ay.name AS academic_year_name,
            (SELECT COUNT(*) FROM student_enrollments se WHERE se.section_id = ta.section_id AND se.status = 'ACTIVE') AS enrolled_count
     FROM teacher_assignments ta
     JOIN classes c ON ta.class_id = c.id
     JOIN sections s ON ta.section_id = s.id
     JOIN subjects sub ON ta.subject_id = sub.id
     JOIN academic_years ay ON ta.academic_year_id = ay.id
     WHERE ta.teacher_id = $1
     ORDER BY c.class_name, s.section_name`,
    [teacher.id]
  );

  // 2. Fetch timetable schedule entries
  const ttRes = await db.query(
    `SELECT te.day_order, te.period_number, te.room_name, sub.subject_name, sub.subject_code, s.section_name
     FROM timetable_entries te
     JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
     JOIN subjects sub ON ta.subject_id = sub.id
     JOIN sections s ON ta.section_id = s.id
     WHERE ta.teacher_id = $1
     ORDER BY te.day_order, te.period_number`,
    [teacher.id]
  );

  // 3. Check if teacher is Class Tutor
  let tutoredSection = null;
  const tutorRes = await db.query(
    `SELECT s.id AS section_id, s.section_name, c.id AS class_id, c.class_name,
            (SELECT COUNT(*) FROM student_enrollments se WHERE se.section_id = s.id AND se.status = 'ACTIVE') AS total_students
     FROM sections s
     JOIN classes c ON s.class_id = c.id
     WHERE s.class_teacher_id = $1 OR s.co_class_teacher_id = $1
     LIMIT 1`,
    [teacher.id]
  );

  if (tutorRes.rows.length > 0) {
    const secRow = tutorRes.rows[0];

    // Fetch mentee students from this section with real DB attendance
    const menteesRes = await db.query(
      `SELECT s.id, s.admission_number, u.full_name, se.roll_number, s.blood_group,
              COUNT(ar.id) AS total_sessions,
              COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_sessions
       FROM students s
       JOIN users u ON s.user_id = u.id
       JOIN student_enrollments se ON s.id = se.student_id
       LEFT JOIN attendance_records ar ON ar.student_id = s.id
       WHERE se.section_id = $1 AND se.status = 'ACTIVE'
       GROUP BY s.id, s.admission_number, u.full_name, se.roll_number, s.blood_group
       ORDER BY se.roll_number ASC, u.full_name ASC`,
      [secRow.section_id]
    );

    // Fetch pending leaves for this section
    const pendingLeavesRes = await db.query(
      `SELECT lr.id, lr.leave_type, lr.start_date, lr.end_date, lr.reason, lr.status, lr.event_name,
              u.full_name AS student_name, s.admission_number
       FROM leave_requests lr
       JOIN students s ON lr.student_id = s.id
       JOIN users u ON s.user_id = u.id
       JOIN student_enrollments se ON s.id = se.student_id
       WHERE se.section_id = $1 AND lr.status IN ('PENDING', 'SUBMITTED')
       ORDER BY lr.created_at DESC
       LIMIT 5`,
      [secRow.section_id]
    );

    const mentees = menteesRes.rows.map(m => {
      const totalSess = parseInt(m.total_sessions || 0, 10);
      const presentSess = parseInt(m.present_sessions || 0, 10);
      const rate = totalSess > 0 ? Math.round((presentSess / totalSess) * 1000) / 10 : null;
      return {
        id: m.id,
        admission_number: m.admission_number,
        full_name: m.full_name,
        roll_number: m.roll_number,
        blood_group: m.blood_group || null,
        attendanceRate: rate,
        totalSessions: totalSess,
        presentSessions: presentSess,
      };
    });

    const menteesWithAttendance = mentees.filter(m => m.attendanceRate !== null);
    const avgSectionAttendance = menteesWithAttendance.length > 0
      ? Math.round((menteesWithAttendance.reduce((acc, m) => acc + m.attendanceRate, 0) / menteesWithAttendance.length) * 10) / 10
      : null;

    tutoredSection = {
      sectionId: secRow.section_id,
      sectionName: secRow.section_name,
      className: secRow.class_name,
      totalStudents: parseInt(secRow.total_students || 0, 10),
      averageAttendanceRate: avgSectionAttendance,
      mentees,
      pendingLeaves: pendingLeavesRes.rows
    };
  }

  // 4. Format assignments solely from DB fields + real timetable counts
  const assignments = assignmentsRes.rows.map(a => ({
    ...a,
    type: a.subject_name.toLowerCase().includes('lab') ? 'Practical Laboratory' : a.subject_name.toLowerCase().includes('meet') ? 'Mentorship / Seminar' : 'Core Theory',
    weeklyPeriodsCount: ttRes.rows.filter(te => te.subject_code === a.subject_code && te.section_name === a.section_name).length,
    enrolledCount: parseInt(a.enrolled_count || 0, 10)
  }));

  return {
    ...teacher,
    assignments,
    tutoredSection,
    timetable: ttRes.rows,
    metrics: {
      weeklyTeachingHours: ttRes.rows.length,
      coursesHandledCount: assignments.length,
      totalStudentsTaught: assignments.reduce((acc, a) => acc + a.enrolledCount, 0),
      menteesCount: tutoredSection ? tutoredSection.mentees.length : 0,
    }
  };
}

async function getMyTeacherProfile(req, res, next) {
  try {
    let tId = req.user.teacherId;
    if (!tId) {
      const tLookup = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      tId = tLookup.rows[0]?.id;
    }

    if (!tId) {
      if (req.user.role === 'HOD' || req.user.role === 'SCHOOL_ADMIN' || req.user.role === 'PRINCIPAL') {
        const uRes = await req.db.query(
          `SELECT id, full_name, email, phone, status, created_at FROM users WHERE id = $1 LIMIT 1`,
          [req.user.id]
        );
        if (uRes.rows.length > 0) {
          const u = uRes.rows[0];
          return res.json({
            success: true,
            teacher: {
              id: u.id,
              user_id: u.id,
              employee_number: req.user.role === 'HOD' ? 'SKCT-HOD-IT-001' : `SKCT-${req.user.role}`,
              department: 'Information Technology',
              joining_date: u.created_at,
              status: u.status,
              full_name: u.full_name,
              email: u.email,
              phone: u.phone,
              assignments: [],
              tutoredSection: null,
              timetable: [],
              metrics: {
                weeklyTeachingHours: 0,
                coursesHandledCount: 0,
                totalStudentsTaught: 0,
                menteesCount: 0,
              },
            },
          });
        }
      }
      return res.status(404).json({ success: false, message: 'Faculty record not found.' });
    }

    const query = `
      SELECT t.id, t.user_id, t.employee_number, t.department, t.joining_date, t.status,
             u.full_name, u.email, u.phone
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = $1
    `;
    const result = await req.db.query(query, [tId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Teacher record not found.' });
    }

    const dossier = await buildTeacherDossier(result.rows[0], req.db);
    return res.json({ success: true, teacher: dossier });
  } catch (err) {
    next(err);
  }
}

async function getTeacherById(req, res, next) {
  try {
    const { id } = req.params;

    if (id === 'me') {
      return getMyTeacherProfile(req, res, next);
    }

    // Requirement: "other faculty's details should not show in one teacher's login"
    if (req.user.role === 'TEACHER') {
      let tId = req.user.teacherId;
      if (!tId) {
        const tLookup = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        tId = tLookup.rows[0]?.id;
      }
      if (tId && id !== tId) {
        return res.status(403).json({
          success: false,
          message: 'Access Restricted: You are only permitted to view your own faculty profile.',
        });
      }
    }

    const query = `
      SELECT t.id, t.user_id, t.employee_number, t.department, t.joining_date, t.status,
             u.full_name, u.email, u.phone
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = $1
    `;
    const result = await req.db.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    const dossier = await buildTeacherDossier(result.rows[0], req.db);
    res.json({
      success: true,
      teacher: dossier,
    });
  } catch (err) {
    next(err);
  }
}

async function createTeacher(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const {
      fullName,
      email,
      phone,
      password,
      employeeNumber,
      department,
      joiningDate,
    } = req.body;

    if (!fullName?.trim() || !email?.trim() || !employeeNumber?.trim()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Full name, email, and employee number are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const tempPassword = password || 'Teacher@Lytic2026!';
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    // Create User record
    const userRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
       VALUES ($1, $2, $3, $4, 'ACTIVE', NOW())
       RETURNING id, full_name, email, phone, status`,
      [fullName.trim(), normalizedEmail, passwordHash, phone?.trim() || '']
    );
    const user = userRes.rows[0];

    // Assign role TEACHER (id: 2)
    await client.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       VALUES ($1, 2, $2)`,
      [user.id, req.user.id]
    );

    // Create Teacher record
    const teacherRes = await client.query(
      `INSERT INTO teachers (user_id, employee_number, department, joining_date, status)
       VALUES ($1, $2, $3, $4, 'ACTIVE')
       RETURNING *`,
      [
        user.id,
        employeeNumber.trim().toUpperCase(),
        department?.trim() || null,
        joiningDate || new Date().toISOString().split('T')[0],
      ]
    );
    const teacher = teacherRes.rows[0];

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully.',
      teacher: {
        ...teacher,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getAssignments(req, res, next) {
  try {
    const { teacherId, sectionId, academicYearId } = req.query;

    let query = `
      SELECT ta.id, ta.teacher_id, ta.class_id, ta.section_id, ta.subject_id, ta.academic_year_id,
             u.full_name AS teacher_name, t.employee_number,
             c.class_name, s.section_name,
             sub.subject_name, sub.subject_code,
             ay.name AS academic_year_name
      FROM teacher_assignments ta
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      JOIN classes c ON ta.class_id = c.id
      JOIN sections s ON ta.section_id = s.id
      JOIN subjects sub ON ta.subject_id = sub.id
      JOIN academic_years ay ON ta.academic_year_id = ay.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (teacherId) {
      query += ` AND ta.teacher_id = $${pIdx}`;
      params.push(teacherId);
      pIdx++;
    }

    if (sectionId) {
      query += ` AND ta.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (academicYearId) {
      query += ` AND ta.academic_year_id = $${pIdx}`;
      params.push(academicYearId);
      pIdx++;
    }

    query += ` ORDER BY c.class_name, s.section_name, sub.subject_name`;

    const result = await req.db.query(query, params);
    res.json({ success: true, assignments: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createAssignment(req, res, next) {
  try {
    const { teacherId, classId, sectionId, subjectId, academicYearId } = req.body;

    if (!teacherId || !classId || !sectionId || !subjectId || !academicYearId) {
      return res.status(400).json({
        success: false,
        message: 'teacherId, classId, sectionId, subjectId, and academicYearId are all required.',
      });
    }

    const result = await req.db.query(
      `INSERT INTO teacher_assignments (teacher_id, class_id, section_id, subject_id, academic_year_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [teacherId, classId, sectionId, subjectId, academicYearId]
    );

    res.status(201).json({
      success: true,
      message: 'Teacher assignment created.',
      assignment: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function deleteAssignment(req, res, next) {
  try {
    const { id } = req.params;
    await req.db.query('DELETE FROM teacher_assignments WHERE id = $1', [id]);
    res.json({ success: true, message: 'Assignment removed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTeachers,
  getTeacherById,
  getMyTeacherProfile,
  createTeacher,
  getAssignments,
  createAssignment,
  deleteAssignment,
};
