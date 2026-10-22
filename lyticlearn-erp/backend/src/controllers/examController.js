/**
 * Examinations Controller
 * Handles exams, exam subjects, mark entry, and report cards.
 */

async function getExams(req, res, next) {
  try {
    const { academicYearId, status } = req.query;

    let query = `
      SELECT e.id, e.exam_name, e.start_date, e.end_date, e.status, e.created_at,
             ay.id AS academic_year_id, ay.name AS academic_year_name,
             COUNT(DISTINCT es.id) AS subjects_count
      FROM exams e
      JOIN academic_years ay ON e.academic_year_id = ay.id
      LEFT JOIN exam_subjects es ON e.id = es.exam_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (academicYearId) {
      query += ` AND e.academic_year_id = $${pIdx}`;
      params.push(academicYearId);
      pIdx++;
    }

    if (status) {
      query += ` AND e.status = $${pIdx}`;
      params.push(status);
      pIdx++;
    }

    query += ` GROUP BY e.id, e.exam_name, e.start_date, e.end_date, e.status, e.created_at, ay.id, ay.name
               ORDER BY e.start_date DESC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, exams: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createExam(req, res, next) {
  try {
    const { examName, academicYearId, startDate, endDate, status = 'PLANNED' } = req.body;

    if (!examName?.trim() || !academicYearId) {
      return res.status(400).json({ success: false, message: 'examName and academicYearId are required.' });
    }

    const result = await req.db.query(
      `INSERT INTO exams (exam_name, academic_year_id, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [examName.trim(), academicYearId, startDate || null, endDate || null, status]
    );

    res.status(201).json({ success: true, exam: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function updateExamStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['PLANNED', 'ONGOING', 'COMPLETED', 'PUBLISHED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const result = await req.db.query(
      `UPDATE exams SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Exam not found.' });
    }

    res.json({ success: true, exam: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getExamSubjects(req, res, next) {
  try {
    const { examId } = req.params;
    const { sectionId } = req.query;

    let query = `
      SELECT es.id, es.exam_id, es.section_id, es.subject_id, es.max_marks, es.pass_marks, es.exam_date,
             sub.subject_name, sub.subject_code,
             s.section_name, c.class_name,
             COUNT(sm.id) AS marks_entered_count
      FROM exam_subjects es
      JOIN subjects sub ON es.subject_id = sub.id
      JOIN sections s ON es.section_id = s.id
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN student_marks sm ON es.id = sm.exam_subject_id
      WHERE es.exam_id = $1
    `;
    const params = [examId];

    if (sectionId) {
      query += ` AND es.section_id = $2`;
      params.push(sectionId);
    }

    query += ` GROUP BY es.id, es.exam_id, es.section_id, es.subject_id, es.max_marks, es.pass_marks, es.exam_date,
                        sub.subject_name, sub.subject_code, s.section_name, c.class_name
               ORDER BY es.exam_date ASC, sub.subject_name ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, examSubjects: result.rows });
  } catch (err) {
    next(err);
  }
}

async function addExamSubject(req, res, next) {
  try {
    const { examId } = req.params;
    const { sectionId, subjectId, maxMarks, passMarks = 0, examDate } = req.body;

    if (!sectionId || !subjectId || !maxMarks) {
      return res.status(400).json({ success: false, message: 'sectionId, subjectId, and maxMarks are required.' });
    }

    const result = await req.db.query(
      `INSERT INTO exam_subjects (exam_id, section_id, subject_id, max_marks, pass_marks, exam_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [examId, sectionId, subjectId, maxMarks, passMarks, examDate || null]
    );

    res.status(201).json({ success: true, examSubject: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getSubjectMarks(req, res, next) {
  try {
    const { examSubjectId } = req.params;

    // Fetch exam subject metadata
    const esRes = await req.db.query(
      `SELECT es.*, e.exam_name, e.status AS exam_status, sub.subject_name, s.section_name, c.class_name
       FROM exam_subjects es
       JOIN exams e ON es.exam_id = e.id
       JOIN subjects sub ON es.subject_id = sub.id
       JOIN sections s ON es.section_id = s.id
       JOIN classes c ON s.class_id = c.id
       WHERE es.id = $1`,
      [examSubjectId]
    );

    if (esRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Exam subject not found.' });
    }

    const examSubject = esRes.rows[0];

    // Fetch all enrolled students in this section along with their entered marks
    const marksRes = await req.db.query(
      `SELECT st.id AS student_id, st.full_name, st.admission_number, se.roll_number,
              sm.id AS mark_id, sm.marks_obtained, sm.remarks, sm.updated_at,
              u.full_name AS updated_by_teacher_name
       FROM student_enrollments se
       JOIN students st ON se.student_id = st.id
       LEFT JOIN student_marks sm ON sm.exam_subject_id = $1 AND sm.student_id = st.id
       LEFT JOIN teachers t ON sm.updated_by = t.id
       LEFT JOIN users u ON t.user_id = u.id
       WHERE se.section_id = $2 AND se.status = 'ACTIVE'
       ORDER BY se.roll_number ASC, st.full_name ASC`,
      [examSubjectId, examSubject.section_id]
    );

    res.json({
      success: true,
      examSubject,
      students: marksRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function recordMarks(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { examSubjectId } = req.params;
    const { marks } = req.body; // array of { studentId, marksObtained, remarks }

    if (!Array.isArray(marks) || marks.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'A non-empty marks array is required.' });
    }

    // Verify exam subject and maxMarks
    const esRes = await client.query('SELECT max_marks FROM exam_subjects WHERE id = $1', [examSubjectId]);
    if (esRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Exam subject not found.' });
    }
    const maxMarks = Number(esRes.rows[0].max_marks);

    // Resolve teacher ID
    let teacherId = null;
    if (req.user.role === 'TEACHER') {
      const tRes = await client.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
      teacherId = tRes.rows[0]?.id;
    } else {
      const anyTeacher = await client.query('SELECT id FROM teachers LIMIT 1');
      teacherId = anyTeacher.rows[0]?.id;
    }

    if (!teacherId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Teacher profile required to record marks.' });
    }

    for (const item of marks) {
      const { studentId, marksObtained, remarks = null } = item;
      if (!studentId || marksObtained === undefined || marksObtained === null) continue;

      const numMarks = Number(marksObtained);
      if (isNaN(numMarks) || numMarks < 0 || numMarks > maxMarks) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          message: `Marks obtained (${marksObtained}) must be between 0 and maximum marks (${maxMarks}).`,
        });
      }

      await client.query(
        `INSERT INTO student_marks (exam_subject_id, student_id, marks_obtained, remarks, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (exam_subject_id, student_id)
         DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained, remarks = EXCLUDED.remarks,
                       updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
        [examSubjectId, studentId, numMarks, remarks, teacherId]
      );
    }

    await client.query('COMMIT');
    res.json({ success: true, message: 'Marks recorded successfully.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getStudentReportCard(req, res, next) {
  try {
    const { studentId } = req.params;
    const { examId } = req.query;

    let query = `
      SELECT sm.id, sm.marks_obtained, sm.remarks,
             es.max_marks, es.pass_marks, es.exam_date,
             sub.subject_name, sub.subject_code,
             e.id AS exam_id, e.exam_name, e.status AS exam_status
      FROM student_marks sm
      JOIN exam_subjects es ON sm.exam_subject_id = es.id
      JOIN exams e ON es.exam_id = e.id
      JOIN subjects sub ON es.subject_id = sub.id
      WHERE sm.student_id = $1
    `;
    const params = [studentId];

    if (examId) {
      query += ` AND e.id = $2`;
      params.push(examId);
    }

    query += ` ORDER BY e.start_date DESC, sub.subject_name ASC`;

    const result = await req.db.query(query, params);

    // Calculate totals
    let totalObtained = 0;
    let totalMax = 0;
    result.rows.forEach(r => {
      totalObtained += Number(r.marks_obtained);
      totalMax += Number(r.max_marks);
    });

    const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : 0;

    res.json({
      success: true,
      marks: result.rows,
      summary: {
        totalObtained,
        totalMax,
        percentage: Number(percentage),
        grade: percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F',
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getExams,
  createExam,
  updateExamStatus,
  getExamSubjects,
  addExamSubject,
  getSubjectMarks,
  recordMarks,
  getStudentReportCard,
};
