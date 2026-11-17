/**
 * Digital Classroom Controller
 * Provides Google Classroom-style Stream, Classwork, Materials, Assignments, Submissions, and People.
 */

async function getCourses(req, res, next) {
  try {
    const querySectionId = req.query.sectionId;
    let sectionId = req.user?.sectionId;

    if (req.user?.role === 'TEACHER') {
      let teacherId = req.user.teacherId;
      if (!teacherId) {
        const tRes = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        teacherId = tRes.rows[0]?.id;
      }
      
      let teacherQuery = `
        SELECT s.id AS subject_id, s.subject_code, s.subject_name,
               sec.id AS section_id, sec.section_name, c.class_name,
               u.full_name AS teacher_name, u.email AS teacher_email,
               ta.id AS teacher_assignment_id,
               COUNT(DISTINCT cp.id) AS total_posts,
               COUNT(DISTINCT CASE WHEN cp.post_type = 'ASSIGNMENT' THEN cp.id END) AS total_assignments,
               COUNT(DISTINCT CASE WHEN cp.post_type = 'MATERIAL' THEN cp.id END) AS total_materials
        FROM teacher_assignments ta
        JOIN subjects s ON ta.subject_id = s.id
        JOIN sections sec ON ta.section_id = sec.id
        JOIN classes c ON sec.class_id = c.id
        JOIN teachers t ON ta.teacher_id = t.id
        JOIN users u ON t.user_id = u.id
        LEFT JOIN classroom_posts cp ON cp.subject_id = s.id AND cp.section_id = ta.section_id
        WHERE ta.teacher_id = $1
      `;
      const params = [teacherId];
      if (querySectionId && querySectionId !== 'ALL') {
        teacherQuery += ` AND ta.section_id = $2`;
        params.push(querySectionId);
      }
      teacherQuery += `
        GROUP BY s.id, s.subject_code, s.subject_name, sec.id, sec.section_name, c.class_name, u.full_name, u.email, ta.id
        ORDER BY sec.section_name ASC, s.subject_code ASC;
      `;

      const coursesRes = await req.db.query(teacherQuery, params);

      // If teacher is also a class tutor, ensure tutored section courses are accessible if no specific teaching course
      if (req.user.isClassTutor && req.user.tutoredSectionId && coursesRes.rows.length === 0) {
        const tutorCourses = await req.db.query(`
          SELECT s.id AS subject_id, s.subject_code, s.subject_name,
                 sec.id AS section_id, sec.section_name, c.class_name,
                 u.full_name AS teacher_name, u.email AS teacher_email,
                 ta.id AS teacher_assignment_id,
                 COUNT(DISTINCT cp.id) AS total_posts,
                 COUNT(DISTINCT CASE WHEN cp.post_type = 'ASSIGNMENT' THEN cp.id END) AS total_assignments,
                 COUNT(DISTINCT CASE WHEN cp.post_type = 'MATERIAL' THEN cp.id END) AS total_materials
          FROM teacher_assignments ta
          JOIN subjects s ON ta.subject_id = s.id
          JOIN sections sec ON ta.section_id = sec.id
          JOIN classes c ON sec.class_id = c.id
          JOIN teachers t ON ta.teacher_id = t.id
          JOIN users u ON t.user_id = u.id
          LEFT JOIN classroom_posts cp ON cp.subject_id = s.id AND cp.section_id = ta.section_id
          WHERE ta.section_id = $1
          GROUP BY s.id, s.subject_code, s.subject_name, sec.id, sec.section_name, c.class_name, u.full_name, u.email, ta.id
          ORDER BY sec.section_name ASC, s.subject_code ASC;
        `, [req.user.tutoredSectionId]);
        return res.json({
          success: true,
          courses: tutorCourses.rows,
        });
      }

      return res.json({
        success: true,
        courses: coursesRes.rows,
      });
    }

    if (querySectionId && querySectionId !== 'ALL') {
      sectionId = querySectionId;
    } else if (!sectionId && req.user?.role === 'STUDENT') {
      const sRes = await req.db.query(`
        SELECT se.section_id FROM student_enrollments se
        JOIN students s ON se.student_id = s.id
        WHERE (s.user_id = $1 OR LOWER(s.admission_number) = LOWER(SPLIT_PART($2, '@', 1))) AND se.status = 'ACTIVE'
        LIMIT 1;
      `, [req.user.id, req.user.email]);
      sectionId = sRes.rows[0]?.section_id;
    }

    let generalQuery = `
      SELECT s.id AS subject_id, s.subject_code, s.subject_name,
             sec.id AS section_id, sec.section_name, c.class_name,
             u.full_name AS teacher_name, u.email AS teacher_email,
             ta.id AS teacher_assignment_id,
             COUNT(DISTINCT cp.id) AS total_posts,
             COUNT(DISTINCT CASE WHEN cp.post_type = 'ASSIGNMENT' THEN cp.id END) AS total_assignments,
             COUNT(DISTINCT CASE WHEN cp.post_type = 'MATERIAL' THEN cp.id END) AS total_materials
      FROM teacher_assignments ta
      JOIN subjects s ON ta.subject_id = s.id
      JOIN sections sec ON ta.section_id = sec.id
      JOIN classes c ON sec.class_id = c.id
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      LEFT JOIN classroom_posts cp ON cp.subject_id = s.id AND cp.section_id = ta.section_id
    `;
    const genParams = [];

    if (sectionId && sectionId !== 'ALL') {
      generalQuery += ` WHERE ta.section_id = $1`;
      genParams.push(sectionId);
    }

    generalQuery += `
      GROUP BY s.id, s.subject_code, s.subject_name, sec.id, sec.section_name, c.class_name, u.full_name, u.email, ta.id
      ORDER BY sec.section_name ASC, s.subject_code ASC;
    `;

    const coursesRes = await req.db.query(generalQuery, genParams);

    res.json({
      success: true,
      courses: coursesRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function getPosts(req, res, next) {
  try {
    const { subjectId, type, sectionId } = req.query;
    let studentId = req.user?.studentId;

    if (!studentId && req.user?.role === 'STUDENT') {
      const sRes = await req.db.query(
        'SELECT id FROM students WHERE user_id = $1 OR LOWER(admission_number) = LOWER(SPLIT_PART($2, \'@\', 1)) LIMIT 1',
        [req.user.id, req.user.email]
      );
      studentId = sRes.rows[0]?.id;
    }

    let query = `
      SELECT cp.id, cp.section_id, cp.subject_id, cp.post_type, cp.title, cp.content,
             cp.attachment_url, cp.attachment_name,
             to_char(cp.due_date, 'YYYY-MM-DD HH24:MI') AS due_date,
             cp.max_points,
             to_char(cp.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
             sub.subject_code, sub.subject_name,
             u.full_name AS author_name,
             cs.id AS submission_id, cs.status AS submission_status,
             cs.grade AS submission_grade, cs.feedback AS submission_feedback,
             to_char(cs.submitted_at, 'YYYY-MM-DD HH24:MI') AS submitted_at,
             cs.submission_text, cs.attachment_url AS student_attachment_url,
             (SELECT COUNT(*) FROM classroom_submissions WHERE post_id = cp.id) AS total_submissions_count
      FROM classroom_posts cp
      JOIN subjects sub ON cp.subject_id = sub.id
      JOIN users u ON cp.posted_by = u.id
      LEFT JOIN classroom_submissions cs ON cp.id = cs.post_id AND cs.student_id = $1
      WHERE 1=1
    `;
    const params = [studentId || null];
    let pIdx = 2;

    if (subjectId) {
      query += ` AND cp.subject_id = $${pIdx}`;
      params.push(subjectId);
      pIdx++;
    }

    let activeSectionId = sectionId;
    if (!activeSectionId && req.user?.role === 'STUDENT') {
      const secRes = await req.db.query(
        `SELECT se.section_id FROM student_enrollments se
         JOIN students s ON se.student_id = s.id
         WHERE (s.user_id = $1 OR LOWER(s.admission_number) = LOWER(SPLIT_PART($2, '@', 1))) AND se.status = 'ACTIVE'
         LIMIT 1`,
        [req.user.id, req.user.email]
      );
      activeSectionId = secRes.rows[0]?.section_id;
    }

    if (activeSectionId && activeSectionId !== 'ALL') {
      query += ` AND cp.section_id = $${pIdx}`;
      params.push(activeSectionId);
      pIdx++;
    }

    if (type) {
      query += ` AND cp.post_type = $${pIdx}`;
      params.push(type.toUpperCase());
      pIdx++;
    }

    query += ` ORDER BY cp.created_at DESC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, posts: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createPost(req, res, next) {
  try {
    const {
      sectionId,
      subjectId,
      postType = 'MATERIAL',
      title,
      content,
      attachmentUrl,
      attachmentName,
      dueDate,
      maxPoints = 100,
    } = req.body;

    if (!sectionId || !subjectId || !title || !content) {
      return res.status(400).json({
        success: false,
        message: 'sectionId, subjectId, title, and content are required.',
      });
    }

    const validTypes = ['MATERIAL', 'ASSIGNMENT', 'ANNOUNCEMENT'];
    const pType = validTypes.includes(postType.toUpperCase()) ? postType.toUpperCase() : 'MATERIAL';

    const insertRes = await req.db.query(`
      INSERT INTO classroom_posts (
        section_id, subject_id, posted_by, post_type, title, content,
        attachment_url, attachment_name, due_date, max_points, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
      RETURNING *;
    `, [
      sectionId,
      subjectId,
      req.user.id,
      pType,
      title.trim(),
      content.trim(),
      attachmentUrl || null,
      attachmentName || null,
      dueDate || null,
      pType === 'ASSIGNMENT' ? (maxPoints || 100) : null,
    ]);

    res.status(201).json({
      success: true,
      message: `${pType === 'ASSIGNMENT' ? 'Assignment' : pType === 'MATERIAL' ? 'Lecture Material' : 'Announcement'} posted successfully!`,
      post: insertRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function submitAssignment(req, res, next) {
  try {
    const { postId } = req.params;
    const { submissionText, attachmentUrl, attachmentName } = req.body;

    let studentId = req.user?.studentId;
    if (!studentId) {
      const sRes = await req.db.query(
        'SELECT id FROM students WHERE user_id = $1 OR LOWER(admission_number) = LOWER(SPLIT_PART($2, \'@\', 1)) LIMIT 1',
        [req.user.id, req.user.email]
      );
      studentId = sRes.rows[0]?.id;
    }

    if (!studentId) {
      return res.status(403).json({ success: false, message: 'Only students can submit assignments.' });
    }

    const postCheck = await req.db.query(`SELECT id, title, post_type FROM classroom_posts WHERE id = $1`, [postId]);
    if (postCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Classroom post not found.' });
    }

    const result = await req.db.query(`
      INSERT INTO classroom_submissions (
        post_id, student_id, submission_text, attachment_url, attachment_name, status, submitted_at
      )
      VALUES ($1, $2, $3, $4, $5, 'SUBMITTED', NOW())
      ON CONFLICT (post_id, student_id)
      DO UPDATE SET
        submission_text = EXCLUDED.submission_text,
        attachment_url = EXCLUDED.attachment_url,
        attachment_name = EXCLUDED.attachment_name,
        status = 'SUBMITTED',
        submitted_at = NOW()
      RETURNING *;
    `, [postId, studentId, submissionText || 'Assignment submitted online.', attachmentUrl || null, attachmentName || 'Project Submission']);

    res.status(201).json({
      success: true,
      message: 'Assignment submitted successfully!',
      submission: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function getPostSubmissions(req, res, next) {
  try {
    const { postId } = req.params;
    const subsRes = await req.db.query(`
      SELECT cs.id, cs.post_id, cs.student_id, cs.submission_text, cs.attachment_url, cs.attachment_name,
             cs.status, cs.grade, cs.feedback,
             to_char(cs.submitted_at, 'YYYY-MM-DD HH24:MI') AS submitted_at,
             s.full_name, s.admission_number, se.roll_number
      FROM classroom_submissions cs
      JOIN students s ON cs.student_id = s.id
      LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      WHERE cs.post_id = $1
      ORDER BY se.roll_number ASC, s.full_name ASC;
    `, [postId]);

    res.json({ success: true, submissions: subsRes.rows });
  } catch (err) {
    next(err);
  }
}

async function gradeSubmission(req, res, next) {
  try {
    const { submissionId } = req.params;
    const { grade, feedback } = req.body;

    const result = await req.db.query(`
      UPDATE classroom_submissions
      SET grade = $1, feedback = $2, status = 'GRADED', graded_at = NOW(), graded_by = $3
      WHERE id = $4
      RETURNING *;
    `, [grade, feedback || 'Evaluated', req.user.id, submissionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    res.json({ success: true, message: 'Grade recorded successfully!', submission: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getPeople(req, res, next) {
  try {
    let sectionId = req.query.sectionId || req.user?.sectionId || req.user?.tutoredSectionId;
    if (!sectionId) {
      const anySec = await req.db.query(`SELECT id FROM sections WHERE section_name = 'Section E' LIMIT 1;`);
      sectionId = anySec.rows[0]?.id;
    }

    // Faculty members
    const teachersRes = await req.db.query(`
      SELECT DISTINCT t.id, u.full_name, u.email, t.department,
             string_agg(DISTINCT s.subject_name, ', ') AS subjects
      FROM teacher_assignments ta
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      JOIN subjects s ON ta.subject_id = s.id
      WHERE ta.section_id = $1
      GROUP BY t.id, u.full_name, u.email, t.department
      ORDER BY u.full_name ASC;
    `, [sectionId]);

    // Classmates
    const studentsRes = await req.db.query(`
      SELECT s.id, s.admission_number, s.full_name, se.roll_number, u.email
      FROM student_enrollments se
      JOIN students s ON se.student_id = s.id
      LEFT JOIN users u ON s.user_id = u.id
      WHERE se.section_id = $1 AND se.status = 'ACTIVE'
      ORDER BY NULLIF(regexp_replace(se.roll_number, '\\D', '', 'g'), '')::int ASC NULLS LAST, se.roll_number ASC, s.full_name ASC;
    `, [sectionId]);

    res.json({
      success: true,
      teachers: teachersRes.rows,
      students: studentsRes.rows,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCourses,
  getPosts,
  createPost,
  submitAssignment,
  getPostSubmissions,
  gradeSubmission,
  getPeople,
};
