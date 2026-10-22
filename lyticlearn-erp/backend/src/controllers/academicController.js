/**
 * Academic Controller
 * Handles Academic Years, Classes, Sections, and Subjects
 */

async function getAcademicYears(req, res, next) {
  try {
    const result = await req.db.query(
      `SELECT id, name, start_date, end_date, is_current, created_at
       FROM academic_years
       ORDER BY start_date DESC`
    );
    res.json({ success: true, academicYears: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createAcademicYear(req, res, next) {
  try {
    const { name, startDate, endDate, isCurrent } = req.body;
    if (!name || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'Name, startDate, and endDate are required.' });
    }

    if (isCurrent) {
      await req.db.query('UPDATE academic_years SET is_current = false');
    }

    const result = await req.db.query(
      `INSERT INTO academic_years (name, start_date, end_date, is_current)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name.trim(), startDate, endDate, !!isCurrent]
    );

    res.status(201).json({ success: true, academicYear: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getClasses(req, res, next) {
  try {
    const { academicYearId } = req.query;
    let query = `
      SELECT c.id, c.class_name, c.academic_year_id, ay.name AS academic_year_name,
             COUNT(DISTINCT s.id) AS section_count,
             COUNT(DISTINCT se.student_id) AS student_count
      FROM classes c
      JOIN academic_years ay ON c.academic_year_id = ay.id
      LEFT JOIN sections s ON c.id = s.class_id
      LEFT JOIN student_enrollments se ON c.id = se.class_id AND se.status = 'ACTIVE'
    `;
    const params = [];
    if (academicYearId) {
      query += ` WHERE c.academic_year_id = $1`;
      params.push(academicYearId);
    }
    query += ` GROUP BY c.id, c.class_name, c.academic_year_id, ay.name ORDER BY c.class_name ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, classes: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createClass(req, res, next) {
  try {
    const { className, academicYearId } = req.body;
    if (!className || !academicYearId) {
      return res.status(400).json({ success: false, message: 'className and academicYearId are required.' });
    }

    const result = await req.db.query(
      `INSERT INTO classes (class_name, academic_year_id)
       VALUES ($1, $2)
       RETURNING *`,
      [className.trim(), academicYearId]
    );

    res.status(201).json({ success: true, class: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getSections(req, res, next) {
  try {
    const { classId } = req.query;
    let query = `
      SELECT s.id, s.class_id, s.section_name, s.class_teacher_id,
             c.class_name, c.academic_year_id,
             u.full_name AS class_teacher_name,
             COUNT(DISTINCT se.student_id) AS student_count
      FROM sections s
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN teachers t ON s.class_teacher_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN student_enrollments se ON s.id = se.section_id AND se.status = 'ACTIVE'
    `;
    const params = [];
    if (classId) {
      query += ` WHERE s.class_id = $1`;
      params.push(classId);
    }
    query += ` GROUP BY s.id, s.class_id, s.section_name, s.class_teacher_id, c.class_name, c.academic_year_id, u.full_name ORDER BY c.class_name, s.section_name ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, sections: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createSection(req, res, next) {
  try {
    const { classId, sectionName, classTeacherId } = req.body;
    if (!classId || !sectionName) {
      return res.status(400).json({ success: false, message: 'classId and sectionName are required.' });
    }

    const result = await req.db.query(
      `INSERT INTO sections (class_id, section_name, class_teacher_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [classId, sectionName.trim(), classTeacherId || null]
    );

    res.status(201).json({ success: true, section: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getSubjects(req, res, next) {
  try {
    const result = await req.db.query(
      `SELECT id, subject_code, subject_name, description, status
       FROM subjects
       ORDER BY subject_name ASC`
    );
    res.json({ success: true, subjects: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createSubject(req, res, next) {
  try {
    const { subjectCode, subjectName, description } = req.body;
    if (!subjectCode || !subjectName) {
      return res.status(400).json({ success: false, message: 'subjectCode and subjectName are required.' });
    }

    const result = await req.db.query(
      `INSERT INTO subjects (subject_code, subject_name, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [subjectCode.trim().toUpperCase(), subjectName.trim(), description || null]
    );

    res.status(201).json({ success: true, subject: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAcademicYears,
  createAcademicYear,
  getClasses,
  createClass,
  getSections,
  createSection,
  getSubjects,
  createSubject,
};
