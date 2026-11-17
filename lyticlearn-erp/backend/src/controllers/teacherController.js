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

async function getTeacherById(req, res, next) {
  try {
    const { id } = req.params;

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

    const teacher = result.rows[0];

    // Get assignments
    const assignmentsRes = await req.db.query(
      `SELECT ta.id, ta.teacher_id, ta.class_id, ta.section_id, ta.subject_id, ta.academic_year_id,
              c.class_name, s.section_name, sub.subject_name, sub.subject_code, ay.name AS academic_year_name
       FROM teacher_assignments ta
       JOIN classes c ON ta.class_id = c.id
       JOIN sections s ON ta.section_id = s.id
       JOIN subjects sub ON ta.subject_id = sub.id
       JOIN academic_years ay ON ta.academic_year_id = ay.id
       WHERE ta.teacher_id = $1
       ORDER BY c.class_name, s.section_name`,
      [id]
    );

    res.json({
      success: true,
      teacher: {
        ...teacher,
        assignments: assignmentsRes.rows,
      },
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
  createTeacher,
  getAssignments,
  createAssignment,
  deleteAssignment,
};
