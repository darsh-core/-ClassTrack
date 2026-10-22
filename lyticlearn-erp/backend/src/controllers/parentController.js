const bcrypt = require('bcrypt');

/**
 * Parent Controller
 * Manages parent accounts and student linkages.
 */

async function getParents(req, res, next) {
  try {
    const { search } = req.query;

    let query = `
      SELECT p.id, p.user_id, p.relationship, p.created_at,
             u.full_name, u.email, u.phone,
             COUNT(ps.student_id) AS linked_children_count
      FROM parents p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN parent_students ps ON p.id = ps.parent_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (search) {
      query += ` AND (u.full_name ILIKE $${pIdx} OR u.email ILIKE $${pIdx} OR u.phone ILIKE $${pIdx})`;
      params.push(`%${search.trim()}%`);
      pIdx++;
    }

    query += ` GROUP BY p.id, p.user_id, p.relationship, p.created_at, u.full_name, u.email, u.phone
               ORDER BY u.full_name ASC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, parents: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getParentById(req, res, next) {
  try {
    const { id } = req.params;

    const parentRes = await req.db.query(
      `SELECT p.id, p.user_id, p.relationship, p.created_at,
              u.full_name, u.email, u.phone
       FROM parents p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (parentRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Parent not found.' });
    }

    const childrenRes = await req.db.query(
      `SELECT s.*, ps.relationship AS guardian_relationship, ps.is_primary_guardian,
              ps.can_view_fees, ps.can_submit_leave,
              c.class_name, sec.section_name, se.roll_number
       FROM parent_students ps
       JOIN students s ON ps.student_id = s.id
       LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
       LEFT JOIN classes c ON se.class_id = c.id
       LEFT JOIN sections sec ON se.section_id = sec.id
       WHERE ps.parent_id = $1`,
      [id]
    );

    res.json({
      success: true,
      parent: {
        ...parentRes.rows[0],
        children: childrenRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createParent(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { fullName, email, phone, relationship, studentId, isPrimaryGuardian = true } = req.body;

    if (!fullName?.trim() || !email?.trim()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Full name and email are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash('Parent@Lytic2026!', 12);

    const userRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
       VALUES ($1, $2, $3, $4, 'ACTIVE', NOW())
       RETURNING id, full_name, email, phone`,
      [fullName.trim(), normalizedEmail, passwordHash, phone?.trim() || '']
    );
    const user = userRes.rows[0];

    // Role PARENT (id: 3)
    await client.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       VALUES ($1, 3, $2)`,
      [user.id, req.user.id]
    );

    const parentRes = await client.query(
      `INSERT INTO parents (user_id, relationship)
       VALUES ($1, $2)
       RETURNING id, relationship`,
      [user.id, relationship?.trim() || 'Guardian']
    );
    const parent = parentRes.rows[0];

    // Link student if provided
    if (studentId) {
      await client.query(
        `INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave)
         VALUES ($1, $2, $3, $4, true, true)
         ON CONFLICT DO NOTHING`,
        [parent.id, studentId, relationship?.trim() || 'Guardian', !!isPrimaryGuardian]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Parent registered successfully.',
      parent: {
        ...parent,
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

async function linkStudent(req, res, next) {
  try {
    const { id } = req.params; // parent_id
    const { studentId, relationship = 'Guardian', isPrimaryGuardian = false } = req.body;

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required.' });
    }

    await req.db.query(
      `INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave)
       VALUES ($1, $2, $3, $4, true, true)
       ON CONFLICT (parent_id, student_id)
       DO UPDATE SET relationship = EXCLUDED.relationship, is_primary_guardian = EXCLUDED.is_primary_guardian`,
      [id, studentId, relationship, !!isPrimaryGuardian]
    );

    res.json({ success: true, message: 'Student linked to parent.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getParents,
  getParentById,
  createParent,
  linkStudent,
};
