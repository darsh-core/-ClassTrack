/**
 * Student Controller
 * Manages students, enrollments, and profiles.
 */

async function getStudents(req, res, next) {
  try {
    const { search, classId, sectionId, academicYearId, status, page = 1, limit } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = limit !== undefined ? parseInt(limit, 10) : 100;
    const offset = limitNum > 0 ? (pageNum - 1) * limitNum : 0;

    let query = `
      SELECT s.id, s.admission_number, s.full_name, s.date_of_birth, s.gender,
             s.photo_url, s.address, s.admission_date, s.status,
             s.blood_group, s.mother_tongue, s.emergency_contact, s.pin_code, s.personal_email,
             se.id AS enrollment_id, se.roll_number,
             c.id AS class_id, c.class_name,
             sec.id AS section_id, sec.section_name,
             ay.id AS academic_year_id, ay.name AS academic_year_name,
             CASE
               WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
               ELSE COALESCE(tu.full_name, tu2.full_name)
             END AS class_teacher,
             su.email AS email,
             (SELECT pu.phone FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%father%' LIMIT 1) AS father_phone,
             (SELECT pu.full_name FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%father%' LIMIT 1) AS father_name,
             (SELECT pu.phone FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%mother%' LIMIT 1) AS mother_phone,
             (SELECT pu.full_name FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%mother%' LIMIT 1) AS mother_name,
             COALESCE(
               (SELECT pu.phone FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.is_primary_guardian = true LIMIT 1),
               (SELECT pu.phone FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%father%' LIMIT 1),
               (SELECT pu.phone FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%mother%' LIMIT 1),
               s.emergency_contact
             ) AS parent_phone,
             COALESCE(
               (SELECT pu.full_name FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.is_primary_guardian = true LIMIT 1),
               (SELECT pu.full_name FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%father%' LIMIT 1),
               (SELECT pu.full_name FROM parent_students ps JOIN parents p ON ps.parent_id = p.id JOIN users pu ON p.user_id = pu.id WHERE ps.student_id = s.id AND ps.relationship ILIKE '%mother%' LIMIT 1)
             ) AS parent_name
      FROM students s
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
      LEFT JOIN teachers t ON sec.class_teacher_id = t.id
      LEFT JOIN users tu ON t.user_id = tu.id
      LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
      LEFT JOIN users tu2 ON t2.user_id = tu2.id
      LEFT JOIN users su ON s.user_id = su.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (s.full_name ILIKE $${paramIndex} OR s.admission_number ILIKE $${paramIndex} OR se.roll_number ILIKE $${paramIndex} OR su.email ILIKE $${paramIndex})`;
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    if (classId) {
      query += ` AND se.class_id = $${paramIndex}`;
      params.push(classId);
      paramIndex++;
    }

    if (sectionId) {
      query += ` AND se.section_id = $${paramIndex}`;
      params.push(sectionId);
      paramIndex++;
    }

    if (academicYearId) {
      query += ` AND se.academic_year_id = $${paramIndex}`;
      params.push(academicYearId);
      paramIndex++;
    }

    if (status) {
      query += ` AND s.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    // Total count query
    const countQuery = `SELECT COUNT(*) FROM (${query}) AS total`;
    const countRes = await req.db.query(countQuery, params);
    const totalCount = parseInt(countRes.rows[0].count, 10);

    query += ` ORDER BY NULLIF(regexp_replace(se.roll_number, '\\D', '', 'g'), '')::int ASC NULLS LAST, se.roll_number ASC, s.full_name ASC`;

    if (limitNum > 0) {
      query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limitNum, offset);
    }

    const result = await req.db.query(query, params);

    res.json({
      success: true,
      students: result.rows,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum > 0 ? limitNum : totalCount,
        totalPages: limitNum > 0 ? Math.ceil(totalCount / limitNum) : 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getStudentById(req, res, next) {
  try {
    const { id } = req.params;

    const studentQuery = `
      SELECT s.*,
             se.id AS enrollment_id, se.roll_number,
             c.id AS class_id, c.class_name,
             sec.id AS section_id, sec.section_name,
             ay.id AS academic_year_id, ay.name AS academic_year_name,
             CASE
               WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
               ELSE COALESCE(tu.full_name, tu2.full_name)
             END AS class_teacher,
             su.email AS email, su.phone AS phone
      FROM students s
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
      LEFT JOIN teachers t ON sec.class_teacher_id = t.id
      LEFT JOIN users tu ON t.user_id = tu.id
      LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
      LEFT JOIN users tu2 ON t2.user_id = tu2.id
      LEFT JOIN users su ON s.user_id = su.id
      WHERE s.id = $1
    `;
    const studentRes = await req.db.query(studentQuery, [id]);

    if (studentRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const student = studentRes.rows[0];

    // Fetch parents
    const parentsQuery = `
      SELECT p.id AS parent_id, u.full_name AS parent_name, u.email, u.phone,
             ps.relationship, ps.is_primary_guardian
      FROM parent_students ps
      JOIN parents p ON ps.parent_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE ps.student_id = $1
    `;
    const parentsRes = await req.db.query(parentsQuery, [id]);

    // Fetch attendance summary
    const attQuery = `
      SELECT
        COUNT(*) AS total_days,
        COUNT(CASE WHEN status = 'PRESENT' THEN 1 END) AS present_days,
        COUNT(CASE WHEN status = 'ABSENT' THEN 1 END) AS absent_days,
        COUNT(CASE WHEN status = 'LATE' THEN 1 END) AS late_days
      FROM attendance_records
      WHERE student_id = $1
    `;
    const attRes = await req.db.query(attQuery, [id]);
    const att = attRes.rows[0];
    const totalDays = parseInt(att.total_days, 10);
    const presentDays = parseInt(att.present_days, 10);
    const attendancePercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    res.json({
      success: true,
      student: {
        ...student,
        parents: parentsRes.rows,
        attendance: {
          totalDays,
          presentDays,
          absentDays: parseInt(att.absent_days, 10),
          lateDays: parseInt(att.late_days, 10),
          percentage: attendancePercentage,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createStudent(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const {
      admissionNumber,
      fullName,
      dateOfBirth,
      gender,
      bloodGroup,
      motherTongue,
      emergencyContact,
      pinCode,
      address,
      admissionDate,
      academicYearId,
      classId,
      sectionId,
      rollNumber,
    } = req.body;

    if (!admissionNumber?.trim() || !fullName?.trim()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Admission number and full name are required.' });
    }

    // Insert Student
    const studentRes = await client.query(
      `INSERT INTO students (admission_number, full_name, date_of_birth, gender, blood_group, mother_tongue, emergency_contact, pin_code, address, admission_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE')
       RETURNING *`,
      [
        admissionNumber.trim().toUpperCase(),
        fullName.trim(),
        dateOfBirth || null,
        gender || null,
        bloodGroup || null,
        motherTongue || null,
        emergencyContact || null,
        pinCode || null,
        address || null,
        admissionDate || new Date().toISOString().split('T')[0],
      ]
    );
    const newStudent = studentRes.rows[0];

    // If enrollment details provided, enroll student
    let enrollment = null;
    if (academicYearId && classId && sectionId) {
      const enrollRes = await client.query(
        `INSERT INTO student_enrollments (student_id, academic_year_id, class_id, section_id, roll_number, status)
         VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
         RETURNING *`,
        [newStudent.id, academicYearId, classId, sectionId, rollNumber || null]
      );
      enrollment = enrollRes.rows[0];
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      student: {
        ...newStudent,
        enrollment,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function updateStudent(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const {
      fullName,
      dateOfBirth,
      gender,
      bloodGroup,
      motherTongue,
      emergencyContact,
      pinCode,
      address,
      status,
      academicYearId,
      classId,
      sectionId,
      rollNumber,
    } = req.body;

    const studentUpdate = await client.query(
      `UPDATE students
       SET full_name = COALESCE($1, full_name),
           date_of_birth = COALESCE($2, date_of_birth),
           gender = COALESCE($3, gender),
           blood_group = COALESCE($4, blood_group),
           mother_tongue = COALESCE($5, mother_tongue),
           emergency_contact = COALESCE($6, emergency_contact),
           pin_code = COALESCE($7, pin_code),
           address = COALESCE($8, address),
           status = COALESCE($9, status),
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [fullName?.trim(), dateOfBirth, gender, bloodGroup, motherTongue, emergencyContact, pinCode, address, status, id]
    );

    if (studentUpdate.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    // Update enrollment if provided
    if (academicYearId && classId && sectionId) {
      await client.query(
        `INSERT INTO student_enrollments (student_id, academic_year_id, class_id, section_id, roll_number, status)
         VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
         ON CONFLICT (student_id, academic_year_id)
         DO UPDATE SET class_id = EXCLUDED.class_id, section_id = EXCLUDED.section_id, roll_number = EXCLUDED.roll_number`,
        [id, academicYearId, classId, sectionId, rollNumber || null]
      );
    }

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Student updated successfully.',
      student: studentUpdate.rows[0],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getMyProfile(req, res, next) {
  try {
    let studentId = req.user?.studentId;
    if (!studentId && req.user?.id) {
      const sRes = await req.db.query(
        'SELECT id FROM students WHERE user_id = $1 OR LOWER(admission_number) = LOWER(SPLIT_PART($2, \'@\', 1)) LIMIT 1',
        [req.user.id, req.user.email]
      );
      studentId = sRes.rows[0]?.id;
    }
    if (!studentId) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }
    req.params.id = studentId;
    return getStudentById(req, res, next);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudents,
  getStudentById,
  getMyProfile,
  createStudent,
  updateStudent,
};
