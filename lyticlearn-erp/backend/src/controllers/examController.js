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
    const component = (req.query.component || 'END_SEM').toUpperCase();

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

    // Fetch all enrolled students in this section along with their entered marks for the specified component
    const marksRes = await req.db.query(
      `SELECT st.id AS student_id, st.full_name, st.admission_number, se.roll_number,
              sm.id AS mark_id, sm.marks_obtained, sm.remarks, sm.component, sm.updated_at,
              u.full_name AS updated_by_teacher_name
       FROM student_enrollments se
       JOIN students st ON se.student_id = st.id
       LEFT JOIN student_marks sm ON sm.exam_subject_id = $1 AND sm.student_id = st.id AND sm.component = $3
       LEFT JOIN teachers t ON sm.updated_by = t.id
       LEFT JOIN users u ON t.user_id = u.id
       WHERE se.section_id = $2 AND se.status = 'ACTIVE'
       ORDER BY se.roll_number ASC, st.full_name ASC`,
      [examSubjectId, examSubject.section_id, component]
    );

    res.json({
      success: true,
      examSubject,
      component,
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
    const { marks, component = 'END_SEM' } = req.body; // array of { studentId, marksObtained, remarks }
    const compNormalized = (component || 'END_SEM').toUpperCase();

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
    const maxMarks = Math.max(Number(esRes.rows[0].max_marks) || 100, 100);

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
        `INSERT INTO student_marks (exam_subject_id, student_id, marks_obtained, remarks, component, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (exam_subject_id, student_id, component)
         DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained, remarks = EXCLUDED.remarks,
                       updated_by = EXCLUDED.updated_by, updated_at = NOW()`,
        [examSubjectId, studentId, numMarks, remarks, compNormalized, teacherId]
      );
    }

    await client.query('COMMIT');
    res.json({ success: true, message: `Marks recorded successfully for ${compNormalized}.` });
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

async function getMyResults(req, res, next) {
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
      return res.status(404).json({
        success: false,
        message: 'No student profile linked to this account.',
      });
    }

    // Student profile info
    const stuRes = await req.db.query(`
      SELECT s.id, s.admission_number, s.full_name, s.date_of_birth, s.gender,
             se.roll_number, c.class_name, sec.section_name, ay.name AS academic_year
      FROM students s
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
      WHERE s.id = $1
    `, [studentId]);
    const student = stuRes.rows[0];

    // Fetch all exams and marks for this student
    const marksRes = await req.db.query(`
      SELECT sm.id, sm.marks_obtained, sm.remarks,
             es.max_marks, es.pass_marks, to_char(es.exam_date, 'YYYY-MM-DD') AS exam_date,
             sub.id AS subject_id, sub.subject_code, sub.subject_name,
             e.id AS exam_id, e.exam_name, e.status AS exam_status,
             to_char(e.start_date, 'YYYY-MM-DD') AS exam_start_date,
             to_char(e.end_date, 'YYYY-MM-DD') AS exam_end_date
      FROM student_marks sm
      JOIN exam_subjects es ON sm.exam_subject_id = es.id
      JOIN exams e ON es.exam_id = e.id
      JOIN subjects sub ON es.subject_id = sub.id
      WHERE sm.student_id = $1
      ORDER BY e.start_date DESC, sub.subject_code ASC
    `, [studentId]);

    // Group marks by Exam
    const examsMap = {};
    for (const row of marksRes.rows) {
      if (!examsMap[row.exam_id]) {
        examsMap[row.exam_id] = {
          examId: row.exam_id,
          examName: row.exam_name,
          examStatus: row.exam_status,
          startDate: row.exam_start_date,
          endDate: row.exam_end_date,
          courses: [],
          totalObtained: 0,
          totalMax: 0,
          totalCredits: 0,
          weightedPoints: 0,
        };
      }

      const marks = Number(row.marks_obtained);
      const maxMarks = Number(row.max_marks);
      let grade = 'B';
      let gradePoint = 6;
      if (marks >= 90) { grade = 'O'; gradePoint = 10; }
      else if (marks >= 80) { grade = 'A+'; gradePoint = 9; }
      else if (marks >= 70) { grade = 'A'; gradePoint = 8; }
      else if (marks >= 60) { grade = 'B+'; gradePoint = 7; }
      else if (marks >= 50) { grade = 'B'; gradePoint = 6; }
      else { grade = 'RA'; gradePoint = 0; }

      const credit = row.subject_code.includes('505') || row.subject_code === 'IT301' ? 4 : 3;

      examsMap[row.exam_id].courses.push({
        subjectId: row.subject_id,
        subjectCode: row.subject_code,
        subjectName: row.subject_name,
        examDate: row.exam_date,
        maxMarks,
        passMarks: Number(row.pass_marks),
        marksObtained: marks,
        grade,
        gradePoint,
        credit,
        result: marks >= Number(row.pass_marks) ? 'PASS' : 'RA',
      });

      examsMap[row.exam_id].totalObtained += marks;
      examsMap[row.exam_id].totalMax += maxMarks;
      examsMap[row.exam_id].totalCredits += credit;
      examsMap[row.exam_id].weightedPoints += (gradePoint * credit);
    }

    const examResults = Object.values(examsMap).map(e => {
      const gpa = e.totalCredits > 0 ? (e.weightedPoints / e.totalCredits).toFixed(2) : '0.00';
      const pct = e.totalMax > 0 ? ((e.totalObtained / e.totalMax) * 100).toFixed(1) : '0.0';
      return {
        ...e,
        gpa: Number(gpa),
        percentage: Number(pct),
        overallResult: e.courses.every(c => c.result === 'PASS') ? 'PASS' : 'RA',
      };
    });

    // Also fetch upcoming planned exams
    const upcomingRes = await req.db.query(`
      SELECT e.id, e.exam_name, to_char(e.start_date, 'YYYY-MM-DD') AS start_date,
             to_char(e.end_date, 'YYYY-MM-DD') AS end_date, e.status
      FROM exams e
      WHERE e.status = 'PLANNED'
      ORDER BY e.start_date ASC
    `);

    res.json({
      success: true,
      student,
      results: examResults,
      upcomingExams: upcomingRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function getClassResults(req, res, next) {
  try {
    let sectionId = req.query.sectionId;
    const examId = req.query.examId;

    if (['STUDENT', 'PARENT'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Class results are restricted to faculty and administration.',
      });
    }

    if (req.user.role === 'TEACHER') {
      // Requirement: "only tutors should see results of their class students alone"
      if (!req.user.isClassTutor || !req.user.tutoredSectionId) {
        return res.status(403).json({
          success: false,
          isClassTutor: false,
          message: 'Access Restricted: Grade sheets are accessible only to designated Class Tutors and the Head of Department. Your assigned course evaluations are under Examinations.',
        });
      }
      sectionId = req.user.tutoredSectionId;
    }

    if (!sectionId) {
      const secRes = await req.db.query("SELECT id FROM sections ORDER BY section_name ASC LIMIT 1");
      sectionId = secRes.rows[0]?.id;
    }

    if (!sectionId) {
      return res.json({ success: true, subjects: [], results: [] });
    }

    // Fetch section info
    const secInfo = await req.db.query(`
      SELECT s.id, s.section_name, c.class_name,
             CASE
               WHEN u.full_name IS NOT NULL AND u2.full_name IS NOT NULL THEN CONCAT(u.full_name, ' & ', u2.full_name)
               ELSE COALESCE(u.full_name, u2.full_name)
             END AS class_tutor_name
      FROM sections s
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN teachers t ON s.class_teacher_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN teachers t2 ON s.co_class_teacher_id = t2.id
      LEFT JOIN users u2 ON t2.user_id = u2.id
      WHERE s.id = $1
    `, [sectionId]);

    // Fetch students enrolled in this section
    const studentsRes = await req.db.query(`
      SELECT st.id, st.admission_number, st.full_name, se.roll_number
      FROM student_enrollments se
      JOIN students st ON se.student_id = st.id
      WHERE se.section_id = $1 AND se.status = 'ACTIVE'
      ORDER BY se.roll_number ASC, st.admission_number ASC
    `, [sectionId]);

    // Fetch subjects configured for exams in this section
    const examSubjectsRes = await req.db.query(`
      SELECT DISTINCT sub.subject_code, sub.subject_name, es.max_marks, es.pass_marks
      FROM exam_subjects es
      JOIN subjects sub ON es.subject_id = sub.id
      WHERE es.section_id = $1
        ${examId ? 'AND es.exam_id = $2' : ''}
      ORDER BY sub.subject_code ASC
    `, examId ? [sectionId, examId] : [sectionId]);

    // Fetch actual marks from DB (averaged/latest across components if multiple)
    const marksRes = await req.db.query(`
      SELECT sm.student_id, sm.marks_obtained, sm.component,
             es.max_marks, es.pass_marks,
             sub.subject_code, sub.subject_name
      FROM student_marks sm
      JOIN exam_subjects es ON sm.exam_subject_id = es.id
      JOIN subjects sub ON es.subject_id = sub.id
      WHERE es.section_id = $1
        ${examId ? 'AND es.exam_id = $2' : ''}
    `, examId ? [sectionId, examId] : [sectionId]);

    const studentMarksMap = {};
    const subjectMetaMap = {};
    for (const sRow of examSubjectsRes.rows) {
      subjectMetaMap[sRow.subject_code] = {
        subject_code: sRow.subject_code,
        subject_name: sRow.subject_name,
        max_marks: Number(sRow.max_marks) || 100,
        pass_marks: Number(sRow.pass_marks) || 50,
      };
    }
    for (const m of marksRes.rows) {
      if (!studentMarksMap[m.student_id]) studentMarksMap[m.student_id] = {};
      studentMarksMap[m.student_id][m.subject_code] = Number(m.marks_obtained);
      if (!subjectMetaMap[m.subject_code]) {
        subjectMetaMap[m.subject_code] = {
          subject_code: m.subject_code,
          subject_name: m.subject_name,
          max_marks: Number(m.max_marks) || 100,
          pass_marks: Number(m.pass_marks) || 50,
        };
      }
    }

    const subjects = Object.values(subjectMetaMap);

    const results = studentsRes.rows.map((st, idx) => {
      const sMarks = studentMarksMap[st.id] || {};
      const markEntries = Object.entries(sMarks);

      let gpa = null;
      let grade = null;
      let overallResult = 'PENDING';

      if (markEntries.length > 0) {
        let weightedPoints = 0;
        let totalCredits = 0;
        let allPassed = true;
        for (const [code, val] of markEntries) {
          const meta = subjectMetaMap[code] || { max_marks: 100, pass_marks: 50 };
          const pct = meta.max_marks > 0 ? (val / meta.max_marks) * 100 : 0;
          let gp = 0;
          if (pct >= 90) gp = 10;
          else if (pct >= 80) gp = 9;
          else if (pct >= 70) gp = 8;
          else if (pct >= 60) gp = 7;
          else if (pct >= 50) gp = 6;
          if (val < meta.pass_marks) allPassed = false;
          const credit = code.includes('505') || code === 'IT301' ? 4 : 3;
          weightedPoints += gp * credit;
          totalCredits += credit;
        }
        gpa = totalCredits > 0 ? Number((weightedPoints / totalCredits).toFixed(2)) : null;
        grade = gpa === null ? null : gpa >= 8.5 ? 'Distinction' : gpa >= 7.0 ? 'First Class' : allPassed ? 'Pass' : 'RA';
        overallResult = allPassed ? 'PASS' : 'RA';
      }

      return {
        id: st.id,
        roll_number: st.roll_number || String(idx + 1).padStart(2, '0'),
        admission_number: st.admission_number,
        full_name: st.full_name,
        marks: sMarks,
        gpa,
        grade,
        result: overallResult,
      };
    });

    res.json({
      success: true,
      section: secInfo.rows[0] || null,
      subjects,
      isClassTutor: true,
      results,
    });
  } catch (err) {
    next(err);
  }
}

const seatingService = require('../services/seatingAllocationService');

/**
 * Triggers the Round-Robin Seating Allocation Workflow
 * Route: POST /api/examinations/:examId/allocate-seating
 */
async function triggerSeatingAllocation(req, res, next) {
  try {
    const { examId } = req.params;
    const { subjectId } = req.body || {};

    const result = await seatingService.allocateSeating({
      db: req.db,
      examId,
      subjectId: subjectId || null,
    });

    res.json({
      success: true,
      message: 'Round-Robin Seating Allocation executed successfully across departments and halls.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Retrieves Seating Allocations for an Exam with Hall, Seat, and Student Details
 * Route: GET /api/examinations/:examId/seating-allocations
 */
async function getSeatingAllocationsHandler(req, res, next) {
  try {
    const { examId } = req.params;
    const { subjectId, hallId } = req.query;

    const allocations = await seatingService.getSeatingAllocations({
      db: req.db,
      examId,
      subjectId: subjectId || null,
      hallId: hallId || null,
    });

    res.json({
      success: true,
      count: allocations.length,
      allocations,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Lists Exam Halls
 * Route: GET /api/examinations/halls
 */
async function getExamHallsHandler(req, res, next) {
  try {
    const halls = await req.db.query(`
      SELECT h.id, h.hall_id, h.hall_name, h.capacity, h.rows_count, h.seats_per_row,
             h.block, h.floor, h.status,
             COUNT(s.id) AS configured_seats_count
      FROM exam_halls h
      LEFT JOIN exam_seats s ON h.id = s.hall_id
      GROUP BY h.id, h.hall_id, h.hall_name, h.capacity, h.rows_count, h.seats_per_row, h.block, h.floor, h.status
      ORDER BY h.hall_id ASC
    `);

    res.json({
      success: true,
      halls: halls.rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Retrieves Student Hall Ticket Data (JSON)
 * Route: GET /api/examinations/halltickets/:studentId
 */
async function getStudentHallTicketHandler(req, res, next) {
  try {
    const { studentId } = req.params;
    const { examId } = req.query;

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId,
      examId: examId || null,
    });

    res.json({
      success: true,
      ticket: ticketData,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Streams Student Hall Ticket PDF
 * Route: GET /api/examinations/halltickets/:studentId/pdf
 */
async function downloadStudentHallTicketPDF(req, res, next) {
  try {
    const { studentId } = req.params;
    const { examId } = req.query;

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId,
      examId: examId || null,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="HallTicket_${ticketData.student.register_no}.pdf"`);

    seatingService.streamHallTicketPDF({ res, ticketData });
  } catch (err) {
    next(err);
  }
}

/**
 * Retrieves Current Student's Hall Ticket (JSON)
 * Route: GET /api/examinations/my-hallticket
 */
async function getMyHallTicketHandler(req, res, next) {
  try {
    // Resolve logged in student ID from user account
    const sRes = await req.db.query(`SELECT id, admission_number, register_no FROM students WHERE user_id = $1 LIMIT 1`, [req.user.id]);
    if (sRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No student profile linked to your user account.' });
    }
    const student = sRes.rows[0];

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId: student.id,
      examId: req.query.examId || null,
    });

    res.json({
      success: true,
      ticket: ticketData,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Streams Current Student's Hall Ticket PDF
 * Route: GET /api/examinations/my-hallticket/pdf
 */
async function downloadMyHallTicketPDF(req, res, next) {
  try {
    const sRes = await req.db.query(`SELECT id, admission_number, register_no FROM students WHERE user_id = $1 LIMIT 1`, [req.user.id]);
    if (sRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No student profile linked to your user account.' });
    }
    const student = sRes.rows[0];

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId: student.id,
      examId: req.query.examId || null,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="HallTicket_${ticketData.student.register_no}.pdf"`);

    seatingService.streamHallTicketPDF({ res, ticketData });
  } catch (err) {
    next(err);
  }
}

/**
 * Streams Door Seating Chart PDF for an Exam Hall
 * Route: GET /api/examinations/:examId/seating-charts/:hallId/pdf
 */
async function downloadSeatingChartPDF(req, res, next) {
  try {
    const { examId, hallId } = req.params;
    const { subjectId } = req.query;

    const hallRes = await req.db.query(`SELECT * FROM exam_halls WHERE id::text = $1 OR hall_id = $1 LIMIT 1`, [hallId]);
    if (hallRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Exam hall not found.' });
    }
    const hall = hallRes.rows[0];

    let exam = null;
    if (examId) {
      const examRes = await req.db.query(`SELECT * FROM exams WHERE id = $1 LIMIT 1`, [examId]);
      if (examRes.rows.length > 0) exam = examRes.rows[0];
    }
    if (!exam) {
      const eRes = await req.db.query(`SELECT * FROM exams ORDER BY start_date DESC LIMIT 1`);
      if (eRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Exam not found.' });
      }
      exam = eRes.rows[0];
    }

    const allocations = await seatingService.getSeatingAllocations({
      db: req.db,
      examId: exam.id || examId,
      subjectId: subjectId || null,
      hallId: hall.hall_id,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="SeatingChart_${hall.hall_id}.pdf"`);

    seatingService.streamSeatingChartPDF({ res, hall, exam, allocations });
  } catch (err) {
    next(err);
  }
}

/**
 * Streams Official Exam Timetable PDF for Current Logged-in Student
 * Route: GET /api/examinations/my-timetable/pdf
 */
async function downloadMyTimetablePDF(req, res, next) {
  try {
    const sRes = await req.db.query(`SELECT id, admission_number, register_no FROM students WHERE user_id = $1 LIMIT 1`, [req.user.id]);
    if (sRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No student profile linked to your user account.' });
    }
    const student = sRes.rows[0];

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId: student.id,
      examId: req.query.examId || null,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ExamTimetable_${ticketData.student.register_no}.pdf"`);

    seatingService.streamExamTimetablePDF({ res, ticketData });
  } catch (err) {
    next(err);
  }
}

/**
 * Streams Official Exam Timetable PDF for a specific Student
 * Route: GET /api/examinations/:examId/timetable/:studentId/pdf
 */
async function downloadStudentTimetablePDF(req, res, next) {
  try {
    const { examId, studentId } = req.params;

    const ticketData = await seatingService.getStudentHallTicketData({
      db: req.db,
      studentId,
      examId,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ExamTimetable_${ticketData.student.register_no}.pdf"`);

    seatingService.streamExamTimetablePDF({ res, ticketData });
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
  getMyResults,
  getClassResults,
  triggerSeatingAllocation,
  getSeatingAllocationsHandler,
  getExamHallsHandler,
  getStudentHallTicketHandler,
  downloadStudentHallTicketPDF,
  getMyHallTicketHandler,
  downloadMyHallTicketPDF,
  downloadMyTimetablePDF,
  downloadStudentTimetablePDF,
  downloadSeatingChartPDF,
};
