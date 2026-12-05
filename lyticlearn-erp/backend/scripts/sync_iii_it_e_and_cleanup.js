/**
 * Sync III Year IT (Section E) from SKCT_DATABASE_III_IT_E - Sheet1.csv,
 * enforce HOD role for only hod.it@skct.edu.in, and remove all III IT G data.
 *
 * Usage:
 *   EC2 MySQL (default from backend/.env): node backend/scripts/sync_iii_it_e_and_cleanup.js
 *   Local PostgreSQL:                     node backend/scripts/sync_iii_it_e_and_cleanup.js --pg
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const DEFAULT_PASSWORD_HASH = '$2b$12$8lTjWgpJ3Rx438ZKd570e.3KO4yAfamzVqO388aaOELnaQtRNubaG'; // Admin@Lytic2026!
const CSV_PATH = path.resolve(__dirname, '../../database/SKCT/SKCT_DATABASE_III_IT_E - Sheet1.csv');

function parseCSV(content) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  return rows;
}

function isPlaceholder(val) {
  if (val === null || val === undefined) return true;
  const s = String(val).trim().toLowerCase();
  return s === '' || s === '-' || s === '.' || s === 'none' || s === 'nil' || s === 'na' || s === 'null';
}

function cleanEmail(val, fallback = null) {
  if (isPlaceholder(val)) return fallback;
  let cleaned = String(val).trim().toLowerCase().replace(/\s+/g, '');
  cleaned = cleaned
    .replace(/\.vom$/i, '.com')
    .replace(/\.con$/i, '.com')
    .replace(/\.iin$/i, '.in')
    .replace(/@gmil\.com$/i, '@gmail.com');
  if (!cleaned.includes('@')) return fallback;
  const parts = cleaned.split('@');
  if (!parts[0] || !parts[1] || !parts[1].includes('.')) return fallback;
  return cleaned;
}

function cleanPhone(val, fallback = null) {
  if (isPlaceholder(val)) return fallback;
  const digits = String(val).replace(/[^0-9+]/g, '').trim();
  if (digits.length < 10) return fallback;
  return digits.slice(0, 20);
}

function parseDob(val) {
  if (isPlaceholder(val)) return '2006-06-15';
  const s = String(val).trim();
  if (s === '17/0/2007') return '2007-01-17';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parts = s.split(/[\/\-]/);
  if (parts.length === 3) {
    const d = String(parseInt(parts[0], 10)).padStart(2, '0');
    let mNum = parseInt(parts[1], 10);
    if (!mNum || mNum < 1) mNum = 1;
    const m = String(mNum).padStart(2, '0');
    let y = parseInt(parts[2], 10);
    if (y < 100) y += 2000;
    return `${y}-${m}-${d}`;
  }
  return '2006-06-15';
}

function normalizeGender(val) {
  if (isPlaceholder(val)) return 'Other';
  const v = String(val).trim().toLowerCase();
  if (v.startsWith('f')) return 'Female';
  if (v.startsWith('m')) return 'Male';
  return 'Other';
}

function normalizeBlood(val) {
  if (isPlaceholder(val)) return null;
  let v = String(val).trim().toUpperCase().replace(/\s+/g, '');
  v = v.replace(/^0/, 'O').replace(/\+VE$/i, '+ve').replace(/-VE$/i, '-ve');
  if (v.endsWith('+') || v.endsWith('-')) v += 've';
  return v;
}

function joinNameParts(parts, fallback) {
  const cleaned = parts
    .map((p) => (isPlaceholder(p) ? '' : String(p).trim()))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(' ') : fallback;
}

async function createDbClient() {
  const usePg = process.argv.includes('--pg') || process.env.DB_DRIVER === 'postgres';
  if (usePg) {
    const { Pool } = require('pg');
    const pool = new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'darsh0011',
      database: 'skct_database',
    });
    const client = await pool.connect();
    return {
      dialect: 'pg',
      async query(sql, params = []) {
        return client.query(sql, params);
      },
      async close() {
        client.release();
        await pool.end();
      },
    };
  }

  const mysql = require('mysql2/promise');
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'darsh0011',
    database: 'skct_database',
  });
  return {
    dialect: 'mysql',
    async query(sql, params = []) {
      const normalizedSql = sql.trim().toUpperCase() === 'BEGIN' ? 'START TRANSACTION' : sql;
      const expandedParams = [];
      const converted = normalizedSql.replace(/\$(\d+)/g, (_, numStr) => {
        expandedParams.push(params[Number(numStr) - 1]);
        return '?';
      });
      const [rows] = await conn.query(converted, expandedParams);
      return { rows: Array.isArray(rows) ? rows : [] };
    },
    async close() {
      await conn.end();
    },
  };
}

async function ensureStudentPersonalEmailColumn(db) {
  if (db.dialect === 'pg') {
    await db.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS personal_email VARCHAR(255)`);
    return;
  }
  const colRes = await db.query(`
    SELECT COUNT(*) AS cnt
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'students'
      AND COLUMN_NAME = 'personal_email'
  `);
  if (Number(colRes.rows[0]?.cnt || 0) === 0) {
    await db.query(`ALTER TABLE students ADD COLUMN personal_email VARCHAR(255) DEFAULT NULL`);
  }
}

async function upsertUserAndRole(db, { fullName, email, phone, roleId, assignedBy }) {
  const existing = await db.query(
    `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [email]
  );

  let userId;
  if (existing.rows.length > 0) {
    userId = existing.rows[0].id;
    await db.query(
      `UPDATE users SET full_name = $1, phone = COALESCE($2, phone, ''), status = 'ACTIVE' WHERE id = $3`,
      [fullName, phone, userId]
    );
  } else {
    userId = crypto.randomUUID();
    await db.query(
      `INSERT INTO users (id, full_name, email, password_hash, phone, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      [userId, fullName, email, DEFAULT_PASSWORD_HASH, phone || '']
    );
  }

  const roleCheck = await db.query(
    `SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = $2 LIMIT 1`,
    [userId, roleId]
  );
  if (roleCheck.rows.length === 0) {
    await db.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
      [userId, roleId, assignedBy]
    );
  }

  return userId;
}

async function run() {
  const db = await createDbClient();
  try {
    const csvContent = fs.readFileSync(CSV_PATH, 'utf8');
    const parsedRows = parseCSV(csvContent).slice(1);
    console.log(`Loaded ${parsedRows.length} III IT E records from spreadsheet CSV (${db.dialect}).`);

    await ensureStudentPersonalEmailColumn(db);
    await db.query('BEGIN');

    // 1. Enforce ONLY hod.it@skct.edu.in as HOD
    const hodRes = await db.query(
      `SELECT id FROM users WHERE LOWER(email) = 'hod.it@skct.edu.in' LIMIT 1`
    );
    if (hodRes.rows.length === 0) {
      throw new Error('Required HOD user hod.it@skct.edu.in not found in users table.');
    }
    const hodUserId = hodRes.rows[0].id;

    // Reassign any other current HOD users to TEACHER (role_id = 2) before removing HOD (7)
    const extraHods = await db.query(
      `SELECT user_id FROM user_roles WHERE role_id = 7 AND user_id <> $1`,
      [hodUserId]
    );
    for (const row of extraHods.rows) {
      const hasTeacher = await db.query(
        `SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = 2 LIMIT 1`,
        [row.user_id]
      );
      if (hasTeacher.rows.length === 0) {
        await db.query(
          `INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at) VALUES ($1, 2, $2, CURRENT_TIMESTAMP)`,
          [row.user_id, hodUserId]
        );
      }
    }
    await db.query(`DELETE FROM user_roles WHERE role_id = 7 AND user_id <> $1`, [hodUserId]);
    await db.query(`UPDATE users SET status = 'ACTIVE' WHERE id = $1`, [hodUserId]);
    const hodRoleCheck = await db.query(
      `SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = 7 LIMIT 1`,
      [hodUserId]
    );
    if (hodRoleCheck.rows.length === 0) {
      await db.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at) VALUES ($1, 7, $1, CURRENT_TIMESTAMP)`,
        [hodUserId]
      );
    }
    console.log('HOD role restricted exclusively to hod.it@skct.edu.in.');

    // 2. Resolve Class (III Year IT), Section E, Section G, Academic Year
    const ayRes = await db.query(
      `SELECT id FROM academic_years WHERE is_current = true LIMIT 1`
    );
    const academicYearId = ayRes.rows[0]?.id;
    const classRes = await db.query(
      `SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1`
    );
    const classId = classRes.rows[0]?.id;
    const secERes = await db.query(
      `SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section E' LIMIT 1`,
      [classId]
    );
    const secEId = secERes.rows[0]?.id;
    const secGRes = await db.query(
      `SELECT id FROM sections WHERE section_name = 'Section G' LIMIT 1`
    );
    const secGId = secGRes.rows[0]?.id;

    if (!academicYearId || !classId || !secEId) {
      throw new Error('Missing academic_year, III Year IT class, or Section E in skct_database.');
    }

    // 3. Remove III IT G data entirely
    const spreadsheetRegSet = new Set(parsedRows.map((r) => String(r[0]).trim().toUpperCase()));

    if (secGId) {
      await db.query(
        `DELETE FROM attendance_records WHERE session_id IN (SELECT id FROM attendance_sessions WHERE section_id = $1)`,
        [secGId]
      );
      await db.query(`DELETE FROM attendance_sessions WHERE section_id = $1`, [secGId]);
      await db.query(
        `DELETE FROM classroom_submissions WHERE post_id IN (SELECT id FROM classroom_posts WHERE section_id = $1)`,
        [secGId]
      );
      await db.query(`DELETE FROM classroom_posts WHERE section_id = $1`, [secGId]);
      await db.query(`DELETE FROM faculty_dated_schedules WHERE section_id = $1`, [secGId]);
      await db.query(`DELETE FROM announcements WHERE section_id = $1`, [secGId]);
      await db.query(
        `DELETE FROM homework_attachments WHERE homework_id IN (
           SELECT h.id FROM homework h JOIN teacher_assignments ta ON h.teacher_assignment_id = ta.id WHERE ta.section_id = $1
         )`,
        [secGId]
      );
      await db.query(
        `DELETE FROM homework WHERE teacher_assignment_id IN (SELECT id FROM teacher_assignments WHERE section_id = $1)`,
        [secGId]
      );
      await db.query(
        `DELETE FROM timetable_entries WHERE teacher_assignment_id IN (SELECT id FROM teacher_assignments WHERE section_id = $1)`,
        [secGId]
      );
      await db.query(`DELETE FROM teacher_assignments WHERE section_id = $1`, [secGId]);
      await db.query(
        `DELETE FROM student_marks WHERE exam_subject_id IN (SELECT id FROM exam_subjects WHERE section_id = $1)`,
        [secGId]
      );
      await db.query(`DELETE FROM exam_subjects WHERE section_id = $1`, [secGId]);
    }

    // Delete any students enrolled in Section G OR not in III IT E spreadsheet
    const allStudentsRes = await db.query(`SELECT id, admission_number, user_id FROM students`);
    const studentsToRemove = allStudentsRes.rows.filter(
      (s) => !spreadsheetRegSet.has(String(s.admission_number || '').trim().toUpperCase())
    );

    for (const st of studentsToRemove) {
      await db.query(`DELETE FROM attendance_records WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM classroom_submissions WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM exam_registrations WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM seating_allocations WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM sms_dispatches WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM student_marks WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM leave_requests WHERE student_id = $1`, [st.id]);
      await db.query(
        `DELETE FROM payments WHERE invoice_id IN (SELECT id FROM student_invoices WHERE student_id = $1)`,
        [st.id]
      );
      await db.query(
        `DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM student_invoices WHERE student_id = $1)`,
        [st.id]
      );
      await db.query(`DELETE FROM student_invoices WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM student_enrollments WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM parent_students WHERE student_id = $1`, [st.id]);
      await db.query(`DELETE FROM students WHERE id = $1`, [st.id]);

      if (st.user_id) {
        await db.query(`DELETE FROM notifications WHERE user_id = $1`, [st.user_id]);
        await db.query(`DELETE FROM audit_logs WHERE user_id = $1`, [st.user_id]);
        await db.query(`DELETE FROM user_roles WHERE user_id = $1`, [st.user_id]);
        await db.query(`DELETE FROM users WHERE id = $1`, [st.user_id]);
      }
    }
    console.log(`Removed ${studentsToRemove.length} non-IT-E students and all Section G data.`);

    // 4. Sync all 63 III IT E students & both parents from spreadsheet
    for (let i = 0; i < parsedRows.length; i++) {
      const r = parsedRows[i];
      const regNo = String(r[0]).trim().toUpperCase();
      const regLower = regNo.toLowerCase();
      const collegeEmail = cleanEmail(r[1], `${regLower}@skct.edu.in`);
      const fullName = String(r[2] || '').trim() || regNo;
      const dob = parseDob(r[3]);
      const gender = normalizeGender(r[4]);
      const bloodGroup = normalizeBlood(r[5]);
      const address = isPlaceholder(r[6]) ? null : String(r[6]).trim();
      const personalEmail = cleanEmail(r[7], null);
      const studentPhone = cleanPhone(r[8], null);

      const rollNumber = String(i + 1).padStart(2, '0');

      const studentUserId = await upsertUserAndRole(db, {
        fullName,
        email: collegeEmail,
        phone: studentPhone,
        roleId: 6,
        assignedBy: hodUserId,
      });

      const existingStudent = await db.query(
        `SELECT id FROM students WHERE LOWER(admission_number) = LOWER($1) LIMIT 1`,
        [regNo]
      );

      let studentId;
      if (existingStudent.rows.length > 0) {
        studentId = existingStudent.rows[0].id;
        await db.query(
          `UPDATE students
           SET admission_number = $1,
               register_no = $1,
               full_name = $2,
               date_of_birth = $3,
               gender = $4,
               blood_group = $5,
               address = $6,
               personal_email = $7,
               emergency_contact = $8,
               user_id = $9,
               status = 'ACTIVE',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $10`,
          [regNo, fullName, dob, gender, bloodGroup, address, personalEmail, studentPhone, studentUserId, studentId]
        );
      } else {
        studentId = crypto.randomUUID();
        await db.query(
          `INSERT INTO students (
             id, admission_number, register_no, full_name, date_of_birth, gender, blood_group,
             address, personal_email, emergency_contact, user_id, admission_date, status, created_at, updated_at
           ) VALUES (
             $1, $2, $2, $3, $4, $5, $6,
             $7, $8, $9, $10, '2024-08-01', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
           )`,
          [studentId, regNo, fullName, dob, gender, bloodGroup, address, personalEmail, studentPhone, studentUserId]
        );
      }

      // Remove any non-Section-E enrollment, upsert Section E enrollment
      await db.query(
        `DELETE FROM student_enrollments WHERE student_id = $1 AND section_id <> $2`,
        [studentId, secEId]
      );
      const enrollRes = await db.query(
        `SELECT id FROM student_enrollments WHERE student_id = $1 AND section_id = $2 LIMIT 1`,
        [studentId, secEId]
      );
      if (enrollRes.rows.length > 0) {
        await db.query(
          `UPDATE student_enrollments
           SET class_id = $1, academic_year_id = $2, roll_number = $3, status = 'ACTIVE'
           WHERE id = $4`,
          [classId, academicYearId, rollNumber, enrollRes.rows[0].id]
        );
      } else {
        await db.query(
          `INSERT INTO student_enrollments (id, student_id, academic_year_id, class_id, section_id, roll_number, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', CURRENT_TIMESTAMP)`,
          [crypto.randomUUID(), studentId, academicYearId, classId, secEId, rollNumber]
        );
      }

      // Father
      const fatherName = joinNameParts([r[9], r[10]], `Father of ${fullName}`);
      const fatherPhone = cleanPhone(r[11], studentPhone);
      const fatherEmail = cleanEmail(r[12], `parent.${regLower}@skct.edu.in`);

      // Mother
      const motherName = joinNameParts([r[13], r[14], r[15]], `Mother of ${fullName}`);
      const motherPhone = cleanPhone(r[16], fatherPhone);
      let motherEmail = cleanEmail(r[17], `mother.${regLower}@skct.edu.in`);
      if (motherEmail === fatherEmail) {
        motherEmail = `mother.${regLower}@skct.edu.in`;
      }

      const guardians = [
        { name: fatherName, phone: fatherPhone, email: fatherEmail, rel: 'Father', primary: true },
        { name: motherName, phone: motherPhone, email: motherEmail, rel: 'Mother', primary: false },
      ];

      const keptParentIds = [];
      for (const g of guardians) {
        const pUserId = await upsertUserAndRole(db, {
          fullName: g.name,
          email: g.email,
          phone: g.phone,
          roleId: 3,
          assignedBy: hodUserId,
        });

        const existingParent = await db.query(
          `SELECT id FROM parents WHERE user_id = $1 LIMIT 1`,
          [pUserId]
        );
        let parentId;
        if (existingParent.rows.length > 0) {
          parentId = existingParent.rows[0].id;
          await db.query(`UPDATE parents SET relationship = $1 WHERE id = $2`, [g.rel, parentId]);
        } else {
          parentId = crypto.randomUUID();
          await db.query(
            `INSERT INTO parents (id, user_id, relationship, created_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
            [parentId, pUserId, g.rel]
          );
        }
        keptParentIds.push(parentId);

        const psRes = await db.query(
          `SELECT 1 FROM parent_students WHERE parent_id = $1 AND student_id = $2 LIMIT 1`,
          [parentId, studentId]
        );
        if (psRes.rows.length > 0) {
          await db.query(
            `UPDATE parent_students
             SET relationship = $1, is_primary_guardian = $2, can_view_fees = $3, can_submit_leave = $4
             WHERE parent_id = $5 AND student_id = $6`,
            [g.rel, db.dialect === 'pg' ? g.primary : (g.primary ? 1 : 0), db.dialect === 'pg' ? true : 1, db.dialect === 'pg' ? true : 1, parentId, studentId]
          );
        } else {
          await db.query(
            `INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
            [parentId, studentId, g.rel, db.dialect === 'pg' ? g.primary : (g.primary ? 1 : 0), db.dialect === 'pg' ? true : 1, db.dialect === 'pg' ? true : 1]
          );
        }
      }

      await db.query(
        `DELETE FROM parent_students WHERE student_id = $1 AND parent_id NOT IN ($2, $3)`,
        [studentId, keptParentIds[0], keptParentIds[1]]
      );
    }

    // 5. Clean up any orphaned parent records & unlinked old placeholder parent/student users
    await db.query(
      `DELETE FROM leave_requests WHERE requested_by NOT IN (SELECT parent_id FROM parent_students)`
    );
    await db.query(
      `DELETE FROM parents WHERE id NOT IN (SELECT DISTINCT parent_id FROM parent_students)`
    );
    await db.query(
      `DELETE FROM user_roles
       WHERE user_id NOT IN (SELECT user_id FROM teachers WHERE user_id IS NOT NULL)
         AND user_id NOT IN (SELECT user_id FROM students WHERE user_id IS NOT NULL)
         AND user_id NOT IN (SELECT user_id FROM parents WHERE user_id IS NOT NULL)
         AND user_id <> $1
         AND user_id NOT IN (SELECT id FROM users WHERE LOWER(email) = 'admin@skct.edu.in')`,
      [hodUserId]
    );
    await db.query(
      `DELETE FROM users
       WHERE id NOT IN (SELECT user_id FROM teachers WHERE user_id IS NOT NULL)
         AND id NOT IN (SELECT user_id FROM students WHERE user_id IS NOT NULL)
         AND id NOT IN (SELECT user_id FROM parents WHERE user_id IS NOT NULL)
         AND id NOT IN (SELECT created_by FROM announcements WHERE created_by IS NOT NULL)
         AND id NOT IN (SELECT created_by FROM school_calendar_events WHERE created_by IS NOT NULL)
         AND id NOT IN (SELECT updated_by FROM school_settings WHERE updated_by IS NOT NULL)
         AND id NOT IN (SELECT dispatched_by FROM sms_dispatches WHERE dispatched_by IS NOT NULL)
         AND id NOT IN (SELECT posted_by FROM classroom_posts WHERE posted_by IS NOT NULL)
         AND id NOT IN (SELECT reviewed_by FROM leave_requests WHERE reviewed_by IS NOT NULL)
         AND id NOT IN (SELECT applicant_user_id FROM leave_requests WHERE applicant_user_id IS NOT NULL)
         AND id NOT IN (SELECT assigned_by FROM user_roles WHERE assigned_by IS NOT NULL)
         AND id <> $1`,
      [hodUserId]
    );

    await db.query('COMMIT');

    // Summary Verification
    const hodCheck = await db.query(
      `SELECT u.full_name, u.email FROM users u JOIN user_roles ur ON u.id = ur.user_id WHERE ur.role_id = 7`
    );
    const secCounts = await db.query(
      `SELECT sec.section_name, COUNT(se.student_id) AS students
       FROM sections sec LEFT JOIN student_enrollments se ON sec.id = se.section_id
       GROUP BY sec.section_name ORDER BY sec.section_name`
    );
    const parentCount = await db.query(`SELECT COUNT(*) AS cnt FROM parents`);
    const ttCounts = await db.query(
      `SELECT sec.section_name, COUNT(te.id) AS tt_entries
       FROM sections sec
       LEFT JOIN teacher_assignments ta ON sec.id = ta.section_id
       LEFT JOIN timetable_entries te ON ta.id = te.teacher_assignment_id
       GROUP BY sec.section_name ORDER BY sec.section_name`
    );

    console.log('HOD accounts:', hodCheck.rows);
    console.log('Section student counts:', secCounts.rows);
    console.log('Section timetable counts:', ttCounts.rows);
    console.log('Parents count:', parentCount.rows[0]);
  } catch (err) {
    try {
      await db.query('ROLLBACK');
    } catch {}
    console.error('Sync failed:', err);
    process.exit(1);
  } finally {
    await db.close();
  }
}

run();
