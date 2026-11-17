const bcrypt = require('bcrypt');

/**
 * Parent Controller
 * Manages parent accounts and student linkages.
 */

async function getParents(req, res, next) {
  try {
    const { search, sectionId, classId } = req.query;

    if (req.user.role === 'TEACHER') {
      if (!req.user.isClassTutor || !req.user.tutoredSectionId) {
        return res.status(403).json({
          success: false,
          isClassTutor: false,
          message: 'Access Restricted: Parent contact details are confidential and accessible only to designated Class Tutors and the Head of Department.',
          parents: [],
        });
      }
    }

    let query = `
      SELECT
        s.id AS student_id,
        s.admission_number,
        s.full_name AS student_name,
        s.address,
        s.emergency_contact,
        se.roll_number,
        c.id AS class_id,
        c.class_name,
        sec.id AS section_id,
        sec.section_name,
        COALESCE(
          MAX(CASE WHEN ps.is_primary_guardian = true THEN pu.full_name END),
          MAX(CASE WHEN ps.relationship = 'Father' THEN pu.full_name END),
          MAX(pu.full_name)
        ) AS parent_name,
        COALESCE(
          MAX(CASE WHEN ps.is_primary_guardian = true THEN ps.relationship END),
          MAX(CASE WHEN ps.relationship = 'Father' THEN ps.relationship END),
          'Father'
        ) AS relationship,
        MAX(CASE WHEN ps.relationship = 'Father' THEN pu.email END) AS father_email,
        MAX(CASE WHEN ps.relationship = 'Father' THEN pu.phone END) AS father_phone,
        MAX(CASE WHEN ps.relationship = 'Mother' THEN pu.email END) AS mother_email,
        MAX(CASE WHEN ps.relationship = 'Mother' THEN pu.phone END) AS mother_phone,
        COALESCE(
          MAX(CASE WHEN ps.is_primary_guardian = true THEN p.id::text END),
          MAX(CASE WHEN ps.relationship = 'Father' THEN p.id::text END),
          MAX(p.id::text)
        ) AS parent_id
      FROM students s
      JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      JOIN classes c ON se.class_id = c.id
      JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN parent_students ps ON s.id = ps.student_id
      LEFT JOIN parents p ON ps.parent_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (req.user.role === 'TEACHER' && req.user.tutoredSectionId) {
      query += ` AND se.section_id = $${pIdx}`;
      params.push(req.user.tutoredSectionId);
      pIdx++;
    } else if (sectionId) {
      query += ` AND se.section_id = $${pIdx}`;
      params.push(sectionId);
      pIdx++;
    }

    if (classId) {
      query += ` AND se.class_id = $${pIdx}`;
      params.push(classId);
      pIdx++;
    }

    if (search) {
      query += ` AND (
        s.full_name ILIKE $${pIdx} OR
        s.admission_number ILIKE $${pIdx} OR
        se.roll_number ILIKE $${pIdx} OR
        pu.full_name ILIKE $${pIdx} OR
        pu.email ILIKE $${pIdx} OR
        pu.phone ILIKE $${pIdx}
      )`;
      params.push(`%${search.trim()}%`);
      pIdx++;
    }

    query += `
      GROUP BY s.id, s.admission_number, s.full_name, s.address, s.emergency_contact, se.roll_number, c.id, c.class_name, sec.id, sec.section_name
      ORDER BY sec.section_name ASC, NULLIF(regexp_replace(se.roll_number, '\\D', '', 'g'), '')::int ASC
    `;

    const result = await req.db.query(query, params);
    res.json({ success: true, isClassTutor: true, parents: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getParentById(req, res, next) {
  try {
    const { id } = req.params;

    if (req.user.role === 'TEACHER') {
      if (!req.user.isClassTutor || !req.user.tutoredSectionId) {
        return res.status(403).json({
          success: false,
          message: 'Access Restricted: Parent contact details are accessible only to designated Class Tutors and the Head of Department.',
        });
      }
    }

    // Try finding by parent_id
    const parentRes = await req.db.query(
      `SELECT p.id, p.user_id, p.relationship, p.created_at,
              u.full_name, u.email, u.phone
       FROM parents p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (parentRes.rows.length > 0) {
      const parent = parentRes.rows[0];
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
      return res.json({
        success: true,
        parent: {
          ...parent,
          children: childrenRes.rows,
        },
      });
    }

    // Otherwise, try finding by student_id
    const studentParentRes = await req.db.query(
      `SELECT
        s.id AS student_id,
        s.admission_number,
        s.full_name AS student_name,
        s.address,
        s.emergency_contact,
        se.roll_number,
        c.class_name,
        sec.section_name,
        COALESCE(
          MAX(CASE WHEN ps.is_primary_guardian = true THEN pu.full_name END),
          MAX(CASE WHEN ps.relationship = 'Father' THEN pu.full_name END),
          MAX(pu.full_name)
        ) AS parent_name,
        COALESCE(
          MAX(CASE WHEN ps.is_primary_guardian = true THEN ps.relationship END),
          MAX(CASE WHEN ps.relationship = 'Father' THEN ps.relationship END),
          'Father'
        ) AS relationship,
        MAX(CASE WHEN ps.relationship = 'Father' THEN pu.email END) AS father_email,
        MAX(CASE WHEN ps.relationship = 'Father' THEN pu.phone END) AS father_phone,
        MAX(CASE WHEN ps.relationship = 'Mother' THEN pu.email END) AS mother_email,
        MAX(CASE WHEN ps.relationship = 'Mother' THEN pu.phone END) AS mother_phone
      FROM students s
      JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
      JOIN classes c ON se.class_id = c.id
      JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN parent_students ps ON s.id = ps.student_id
      LEFT JOIN parents p ON ps.parent_id = p.id
      LEFT JOIN users pu ON p.user_id = pu.id
      WHERE s.id = $1
      GROUP BY s.id, s.admission_number, s.full_name, s.address, s.emergency_contact, se.roll_number, c.class_name, sec.section_name`,
      [id]
    );

    if (studentParentRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Guardian profile not found.' });
    }

    const sp = studentParentRes.rows[0];
    res.json({
      success: true,
      parent: {
        id: sp.student_id,
        full_name: sp.parent_name,
        relationship: sp.relationship,
        email: sp.father_email || sp.mother_email,
        phone: sp.father_phone || sp.mother_phone,
        father_email: sp.father_email,
        father_phone: sp.father_phone,
        mother_email: sp.mother_email,
        mother_phone: sp.mother_phone,
        student_name: sp.student_name,
        admission_number: sp.admission_number,
        roll_number: sp.roll_number,
        class_name: sp.class_name,
        section_name: sp.section_name,
        address: sp.address,
        children: [
          {
            id: sp.student_id,
            full_name: sp.student_name,
            admission_number: sp.admission_number,
            class_name: sp.class_name,
            section_name: sp.section_name,
            guardian_relationship: sp.relationship,
          }
        ],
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
