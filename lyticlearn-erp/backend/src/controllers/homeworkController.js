/**
 * Homework Controller
 * Manages homework assignments and attachments.
 */

async function getHomework(req, res, next) {
  try {
    const { sectionId, classId, teacherId, status } = req.query;

    let query = `
      SELECT h.id, h.title, h.description, h.assigned_date, h.due_date, h.created_at,
             ta.id AS teacher_assignment_id,
             c.class_name, s.section_name, s.id AS section_id,
             sub.subject_name, sub.subject_code,
             u.full_name AS teacher_name,
             COUNT(ha.id) AS attachments_count
      FROM homework h
      JOIN teacher_assignments ta ON h.teacher_assignment_id = ta.id
      JOIN classes c ON ta.class_id = c.id
      JOIN sections s ON ta.section_id = s.id
      JOIN subjects sub ON ta.subject_id = sub.id
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      LEFT JOIN homework_attachments ha ON h.id = ha.homework_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (sectionId) {
      query += ` AND ta.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (classId) {
      query += ` AND ta.class_id = $${pIdx}`;
      params.push(classId);
      pIdx++;
    }

    if (teacherId) {
      query += ` AND ta.teacher_id = $${pIdx}`;
      params.push(teacherId);
      pIdx++;
    }

    query += ` GROUP BY h.id, h.title, h.description, h.assigned_date, h.due_date, h.created_at,
                        ta.id, c.class_name, s.section_name, s.id, sub.subject_name, sub.subject_code, u.full_name
               ORDER BY h.assigned_date DESC, h.due_date ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, homework: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getHomeworkById(req, res, next) {
  try {
    const { id } = req.params;

    const hwRes = await req.db.query(
      `SELECT h.*, c.class_name, s.section_name, sub.subject_name, u.full_name AS teacher_name
       FROM homework h
       JOIN teacher_assignments ta ON h.teacher_assignment_id = ta.id
       JOIN classes c ON ta.class_id = c.id
       JOIN sections s ON ta.section_id = s.id
       JOIN subjects sub ON ta.subject_id = sub.id
       JOIN teachers t ON ta.teacher_id = t.id
       JOIN users u ON t.user_id = u.id
       WHERE h.id = $1`,
      [id]
    );

    if (hwRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Homework not found.' });
    }

    const attachmentsRes = await req.db.query(
      `SELECT id, file_name, file_url, uploaded_at FROM homework_attachments WHERE homework_id = $1`,
      [id]
    );

    res.json({
      success: true,
      homework: {
        ...hwRes.rows[0],
        attachments: attachmentsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createHomework(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { teacherAssignmentId, title, description, assignedDate, dueDate, attachments } = req.body;

    if (!teacherAssignmentId || !title?.trim()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'teacherAssignmentId and title are required.' });
    }

    const insertRes = await client.query(
      `INSERT INTO homework (teacher_assignment_id, title, description, assigned_date, due_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        teacherAssignmentId,
        title.trim(),
        description?.trim() || null,
        assignedDate || new Date().toISOString().split('T')[0],
        dueDate || null,
      ]
    );
    const newHw = insertRes.rows[0];

    // Optional attachments
    if (Array.isArray(attachments) && attachments.length > 0) {
      for (const att of attachments) {
        if (att.fileName && att.fileUrl) {
          await client.query(
            `INSERT INTO homework_attachments (homework_id, file_name, file_url)
             VALUES ($1, $2, $3)`,
            [newHw.id, att.fileName, att.fileUrl]
          );
        }
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Homework created successfully.',
      homework: newHw,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function deleteHomework(req, res, next) {
  try {
    const { id } = req.params;
    await req.db.query('DELETE FROM homework_attachments WHERE homework_id = $1', [id]);
    await req.db.query('DELETE FROM homework WHERE id = $1', [id]);
    res.json({ success: true, message: 'Homework deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getHomework,
  getHomeworkById,
  createHomework,
  deleteHomework,
};
