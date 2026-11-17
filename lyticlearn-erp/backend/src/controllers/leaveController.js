/**
 * Leave Controller
 * Manages leave requests submitted by parents/students and review workflows.
 * Strictly enforced: Only Class Tutors (e.g. Ms. B Narmatha for Section E) and HOD/Admin can approve leaves.
 */

async function getLeaveRequests(req, res, next) {
  try {
    const { status, studentId } = req.query;

    let query = `
      SELECT lr.*,
             to_char(lr.start_date, 'YYYY-MM-DD') AS start_date,
             to_char(lr.end_date, 'YYYY-MM-DD') AS end_date,
             st.full_name AS student_name, st.admission_number,
             c.class_name, sec.section_name, sec.id AS section_id,
             COALESCE(u.full_name, stu_u.full_name, 'Self (Student)') AS applicant_name,
             u.phone AS parent_phone,
             reviewer.full_name AS reviewer_name
      FROM leave_requests lr
      JOIN students st ON lr.student_id = st.id
      LEFT JOIN parents p ON lr.requested_by = p.id
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN users stu_u ON lr.applicant_user_id = stu_u.id
      LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN users reviewer ON lr.reviewed_by = reviewer.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    let isClassTutor = false;
    let tutoredSectionId = null;

    // Role-based filtering
    if (req.user.role === 'STUDENT') {
      let sId = req.user.studentId;
      if (!sId) {
        const sRes = await req.db.query('SELECT id FROM students WHERE user_id = $1 LIMIT 1', [req.user.id]);
        sId = sRes.rows[0]?.id;
      }
      query += ` AND lr.student_id = $${pIdx}`;
      params.push(sId);
      pIdx++;
    } else if (req.user.role === 'PARENT') {
      const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1', [req.user.id]);
      const parentId = pRes.rows[0]?.id;
      if (!parentId) {
        return res.json({ success: true, leaveRequests: [], isClassTutor: false });
      }
      query += ` AND lr.requested_by = $${pIdx}`;
      params.push(parentId);
      pIdx++;
    } else if (req.user.role === 'TEACHER') {
      let teacherId = req.user.teacherId;
      if (!teacherId) {
        const tRes = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        teacherId = tRes.rows[0]?.id;
      }

      // Check if this teacher is a Class Tutor of any section
      const tutorCheck = await req.db.query(
        'SELECT id, section_name FROM sections WHERE class_teacher_id = $1 LIMIT 1',
        [teacherId]
      );

      if (tutorCheck.rows.length > 0) {
        isClassTutor = true;
        tutoredSectionId = tutorCheck.rows[0].id;
        // Tutor can see leave requests for their tutored section
        query += ` AND se.section_id = $${pIdx}`;
        params.push(tutoredSectionId);
        pIdx++;
      } else {
        // Non-tutor teachers do not manage leaves
        return res.json({
          success: true,
          leaveRequests: [],
          isClassTutor: false,
          message: 'Leave approvals are restricted to Class Tutors and Head of Department.',
        });
      }
    } else if (studentId) {
      query += ` AND lr.student_id = $${pIdx}`;
      params.push(studentId);
      pIdx++;
    }

    if (status) {
      query += ` AND lr.status = $${pIdx}`;
      params.push(status);
      pIdx++;
    }

    query += ` ORDER BY lr.created_at DESC`;

    const result = await req.db.query(query, params);
    res.json({
      success: true,
      leaveRequests: result.rows,
      isClassTutor: req.user.role === 'HOD' || req.user.role === 'SCHOOL_ADMIN' || isClassTutor,
      tutoredSectionId,
    });
  } catch (err) {
    next(err);
  }
}

async function submitLeaveRequest(req, res, next) {
  try {
    const { studentId, startDate, endDate, reason, leaveType = 'LEAVE', eventName, proofUrl } = req.body;

    let targetStudentId = studentId;
    let parentId = null;
    let applicantUserId = req.user?.id || null;

    if (req.user.role === 'STUDENT') {
      targetStudentId = req.user.studentId;
      if (!targetStudentId) {
        const sRes = await req.db.query('SELECT id FROM students WHERE user_id = $1 LIMIT 1', [req.user.id]);
        targetStudentId = sRes.rows[0]?.id;
      }
    } else if (req.user.role === 'PARENT') {
      const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1', [req.user.id]);
      parentId = pRes.rows[0]?.id;

      const linkCheck = await req.db.query(
        'SELECT can_submit_leave FROM parent_students WHERE parent_id = $1 AND student_id = $2',
        [parentId, targetStudentId]
      );
      if (linkCheck.rows.length === 0 || !linkCheck.rows[0].can_submit_leave) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to submit leave for this student.',
        });
      }
    } else {
      const pRes = await req.db.query('SELECT parent_id FROM parent_students WHERE student_id = $1 LIMIT 1', [targetStudentId]);
      parentId = pRes.rows[0]?.parent_id || null;
    }

    if (!targetStudentId || !startDate || !endDate || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'studentId, startDate, endDate, and reason are required.',
      });
    }

    const insertRes = await req.db.query(
      `INSERT INTO leave_requests (
         student_id, requested_by, applicant_user_id, leave_type, event_name,
         start_date, end_date, reason, proof_url, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'SUBMITTED')
       RETURNING *`,
      [
        targetStudentId,
        parentId,
        applicantUserId,
        leaveType.toUpperCase(),
        eventName || null,
        startDate,
        endDate,
        reason.trim(),
        proofUrl || null,
      ]
    );

    res.status(201).json({
      success: true,
      message: `${leaveType === 'ON_DUTY' || leaveType === 'OD' ? 'On Duty (OD)' : 'Leave'} application submitted successfully.`,
      leaveRequest: insertRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function reviewLeaveRequest(req, res, next) {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body; // 'APPROVED' or 'REJECTED'

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED.' });
    }

    // Role authorization: Only Tutors, HOD, and School Admin can approve leaves
    if (req.user.role === 'TEACHER') {
      let teacherId = req.user.teacherId;
      if (!teacherId) {
        const tRes = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        teacherId = tRes.rows[0]?.id;
      }

      // Verify this teacher is the Class Tutor for this student's section
      const tutorAuth = await req.db.query(`
        SELECT s.class_teacher_id, s.section_name, u.full_name AS tutor_name
        FROM leave_requests lr
        JOIN students st ON lr.student_id = st.id
        JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
        JOIN sections s ON se.section_id = s.id
        LEFT JOIN teachers t ON s.class_teacher_id = t.id
        LEFT JOIN users u ON t.user_id = u.id
        WHERE lr.id = $1
      `, [id]);

      if (tutorAuth.rows.length === 0 || tutorAuth.rows[0].class_teacher_id !== teacherId) {
        const assignedTutor = tutorAuth.rows[0]?.tutor_name || 'Assigned Class Tutor';
        return res.status(403).json({
          success: false,
          message: `Unauthorized: Only the assigned Class Tutor (${assignedTutor}) and Head of Department can approve leaves for this student.`,
        });
      }
    } else if (!['HOD', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only Class Tutors and Head of Department can approve leaves.',
      });
    }

    const reviewerNote = remarks || (status === 'APPROVED' ? 'Approved by Department Tutor' : 'Rejected');

    const result = await req.db.query(
      `UPDATE leave_requests
       SET status = $1, reviewed_by = $2, reviewed_at = NOW(), reviewer_remarks = $3
       WHERE id = $4
       RETURNING *`,
      [status, req.user.id, reviewerNote, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully.`,
      leaveRequest: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLeaveRequests,
  submitLeaveRequest,
  reviewLeaveRequest,
};
