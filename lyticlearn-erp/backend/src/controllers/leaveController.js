/**
 * Leave Controller
 * Manages leave requests submitted by parents/students and review workflows.
 */

async function getLeaveRequests(req, res, next) {
  try {
    const { status, studentId } = req.query;

    let query = `
      SELECT lr.*,
             st.full_name AS student_name, st.admission_number,
             c.class_name, sec.section_name,
             u.full_name AS parent_name, u.phone AS parent_phone,
             reviewer.full_name AS reviewer_name
      FROM leave_requests lr
      JOIN students st ON lr.student_id = st.id
      JOIN parents p ON lr.requested_by = p.id
      JOIN users u ON p.user_id = u.id
      LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN users reviewer ON lr.reviewed_by = reviewer.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    // If PARENT, restrict to their requested leaves
    if (req.user.role === 'PARENT') {
      const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1', [req.user.id]);
      const parentId = pRes.rows[0]?.id;
      if (!parentId) {
        return res.json({ success: true, leaveRequests: [] });
      }
      query += ` AND lr.requested_by = $${pIdx}`;
      params.push(parentId);
      pIdx++;
    }

    if (status) {
      query += ` AND lr.status = $${pIdx}`;
      params.push(status);
      pIdx++;
    }

    if (studentId) {
      query += ` AND lr.student_id = $${pIdx}`;
      params.push(studentId);
      pIdx++;
    }

    query += ` ORDER BY lr.created_at DESC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, leaveRequests: result.rows });
  } catch (err) {
    next(err);
  }
}

async function submitLeaveRequest(req, res, next) {
  try {
    const { studentId, startDate, endDate, reason } = req.body;

    if (!studentId || !startDate || !endDate || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'studentId, startDate, endDate, and reason are required.',
      });
    }

    // Determine requested_by (parent)
    let parentId = null;
    if (req.user.role === 'PARENT') {
      const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1', [req.user.id]);
      parentId = pRes.rows[0]?.id;

      // Verify parent is linked to this student with can_submit_leave permission
      const linkCheck = await req.db.query(
        'SELECT can_submit_leave FROM parent_students WHERE parent_id = $1 AND student_id = $2',
        [parentId, studentId]
      );
      if (linkCheck.rows.length === 0 || !linkCheck.rows[0].can_submit_leave) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to submit leave for this student.',
        });
      }
    } else {
      // Admin creating on behalf of student's guardian
      const pRes = await req.db.query(
        'SELECT parent_id FROM parent_students WHERE student_id = $1 LIMIT 1',
        [studentId]
      );
      parentId = pRes.rows[0]?.parent_id;

      if (!parentId) {
        const anyParent = await req.db.query('SELECT id FROM parents LIMIT 1');
        parentId = anyParent.rows[0]?.id;
      }
    }

    if (!parentId) {
      return res.status(400).json({
        success: false,
        message: 'No parent record found to associate with this leave request.',
      });
    }

    const insertRes = await req.db.query(
      `INSERT INTO leave_requests (student_id, requested_by, start_date, end_date, reason, status)
       VALUES ($1, $2, $3, $4, $5, 'SUBMITTED')
       RETURNING *`,
      [studentId, parentId, startDate, endDate, reason.trim()]
    );

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully.',
      leaveRequest: insertRes.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function reviewLeaveRequest(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'APPROVED' or 'REJECTED'

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED.' });
    }

    const result = await req.db.query(
      `UPDATE leave_requests
       SET status = $1, reviewed_by = $2, reviewed_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, req.user.id, id]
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
