/**
 * SKCT Database Importer
 * Populates skct_database with all 63 students, parents, enrollments,
 * fee structures, invoices, subjects, faculty, and attendance logs.
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
  database: 'skct_database',
});

const CSV_PATH = path.resolve(__dirname, '../../database/SKCT/SKCT_DATABASE_III_IT_E - Sheet1.csv');
const DEFAULT_PASSWORD_HASH = '$2b$12$8lTjWgpJ3Rx438ZKd570e.3KO4yAfamzVqO388aaOELnaQtRNubaG'; // Admin@Lytic2026!

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

function cleanEmail(val, fallback) {
  if (!val || val === '-' || val === '.' || val.toLowerCase() === 'na') {
    return fallback;
  }
  let cleaned = val.trim().toLowerCase();
  cleaned = cleaned.replace('.vom', '.com').replace('.con', '.com').replace('.iin', '.in');
  cleaned = cleaned.replace(/\s+/g, '');
  if (!cleaned.includes('@') || !cleaned.includes('.')) {
    return fallback;
  }
  return cleaned;
}

function cleanPhone(val, fallback = '9876543210') {
  if (!val || val === '-' || val === '.' || val.toLowerCase() === 'na') {
    return fallback;
  }
  const digits = val.replace(/[^0-9+]/g, '').trim();
  if (digits.length < 10) return fallback;
  return digits.substring(0, 20);
}

function parseDob(dobStr) {
  if (!dobStr) return '2006-06-15';
  const s = dobStr.trim();
  if (s === '17/0/2007') return '2007-01-17';

  // Format DD/MM/YYYY
  const parts = s.split(/[\/\-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      const y = parseInt(parts[0], 10);
      const m = String(parseInt(parts[1], 10)).padStart(2, '0');
      const d = String(parseInt(parts[2], 10)).padStart(2, '0');
      return `${y}-${m}-${d}`;
    } else {
      // DD/MM/YYYY
      const d = String(parseInt(parts[0], 10)).padStart(2, '0');
      const m = String(parseInt(parts[1], 10)).padStart(2, '0');
      let y = parseInt(parts[2], 10);
      if (y < 100) y += 2000;
      return `${y}-${m}-${d}`;
    }
  }
  return '2006-06-15';
}

function normalizeGender(val) {
  if (!val) return 'Other';
  const v = val.trim().toLowerCase();
  if (v.includes('fe') || v === 'f') return 'Female';
  if (v.includes('m')) return 'Male';
  return 'Other';
}

function normalizeBlood(val) {
  if (!val) return 'O+ve';
  let v = val.trim().toUpperCase().replace(/\s+/g, '');
  v = v.replace('0+', 'O+').replace('0-', 'O-');
  if (!v.endsWith('VE') && !v.endsWith('+') && !v.endsWith('-')) {
    v += '+ve';
  }
  return v;
}

async function run() {
  const client = await pool.connect();
  try {
    console.log('Beginning SKCT database import transaction...');
    await client.query('BEGIN');

    // 1. Roles
    console.log('1. Seeding system roles...');
    const roles = [
      [1, 'SCHOOL_ADMIN', 'School Administrator', 'Manages school operations'],
      [2, 'TEACHER', 'Teacher / Faculty', 'Manages assigned classes and courses'],
      [3, 'PARENT', 'Parent / Guardian', 'Views linked students and academic progress'],
      [4, 'ACCOUNTANT', 'Accountant', 'Manages fee structures and records'],
      [5, 'PRINCIPAL', 'Principal / Dean', 'Executive academic administrator'],
      [6, 'STUDENT', 'Student', 'Enrolled college student'],
    ];

    for (const [id, code, name, desc] of roles) {
      await client.query(`
        INSERT INTO roles (id, role_code, role_name, description)
        OVERRIDING SYSTEM VALUE
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO UPDATE SET
          role_code = EXCLUDED.role_code,
          role_name = EXCLUDED.role_name,
          description = EXCLUDED.description
      `, [id, code, name, desc]);
    }

    // 2. Academic Year
    console.log('2. Seeding academic year 2026-2027...');
    const ayRes = await client.query(`
      INSERT INTO academic_years (name, start_date, end_date, is_current)
      VALUES ('2026-2027', '2026-06-01', '2027-04-30', true)
      ON CONFLICT (name) DO UPDATE SET is_current = true
      RETURNING id
    `);
    const academicYearId = ayRes.rows[0].id;

    // 3. Admin User
    console.log('3. Seeding SKCT administrator...');
    const adminRes = await client.query(`
      INSERT INTO users (full_name, email, password_hash, phone, status)
      VALUES ('SKCT Administrator', 'admin@skct.edu.in', $1, '8838489102', 'ACTIVE')
      ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
      RETURNING id
    `, [DEFAULT_PASSWORD_HASH]);
    const adminId = adminRes.rows[0].id;

    await client.query(`
      INSERT INTO user_roles (user_id, role_id, assigned_by)
      VALUES ($1, 1, $1)
      ON CONFLICT (user_id, role_id) DO NOTHING
    `, [adminId]);

    // 4. Faculty / Class Teacher
    console.log('4. Seeding faculty Dr. M. Sangeetha...');
    const teacherUserRes = await client.query(`
      INSERT INTO users (full_name, email, password_hash, phone, status)
      VALUES ('Dr. M. Sangeetha', 'sangeetha.it@skct.edu.in', $1, '9876500010', 'ACTIVE')
      ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
      RETURNING id
    `, [DEFAULT_PASSWORD_HASH]);
    const teacherUserId = teacherUserRes.rows[0].id;

    await client.query(`
      INSERT INTO user_roles (user_id, role_id, assigned_by)
      VALUES ($1, 2, $2)
      ON CONFLICT (user_id, role_id) DO NOTHING
    `, [teacherUserId, adminId]);

    const teacherRes = await client.query(`
      INSERT INTO teachers (user_id, employee_number, department, status, joining_date)
      VALUES ($1, 'SKCT-FAC-IT-01', 'Information Technology', 'ACTIVE', '2022-06-01')
      ON CONFLICT (employee_number) DO UPDATE SET department = EXCLUDED.department
      RETURNING id
    `, [teacherUserId]);
    const teacherId = teacherRes.rows[0].id;

    // 5. Class & Section
    console.log("5. Seeding class 'III Year IT' and section 'Section E'...");
    const classRes = await client.query(`
      INSERT INTO classes (academic_year_id, class_name)
      VALUES ($1, 'III Year IT')
      ON CONFLICT (academic_year_id, class_name) DO UPDATE SET class_name = EXCLUDED.class_name
      RETURNING id
    `, [academicYearId]);
    const classId = classRes.rows[0].id;

    const sectionRes = await client.query(`
      INSERT INTO sections (class_id, section_name, class_teacher_id)
      VALUES ($1, 'Section E', $2)
      ON CONFLICT (class_id, section_name) DO UPDATE SET class_teacher_id = EXCLUDED.class_teacher_id
      RETURNING id
    `, [classId, teacherId]);
    const sectionId = sectionRes.rows[0].id;

    // 6. School Settings
    console.log('6. Seeding school settings...');
    const settings = {
      schoolName: 'Sri Krishna College of Technology',
      schoolCode: 'SKCT26',
      contactEmail: 'admin@skct.edu.in',
      phone: '8838489102',
      address: 'Kovaipudur, Coimbatore - 641042',
      affiliationNumber: 'AUTONOMOUS-ANNA-UNIV',
    };
    await client.query(`
      INSERT INTO school_settings (setting_key, setting_value, updated_by)
      VALUES ('general', $1::jsonb, $2)
      ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value
    `, [JSON.stringify(settings), adminId]);

    // 7. IT Subjects & Teacher Assignments
    console.log('7. Seeding Information Technology courses...');
    const subjects = [
      ['Full Stack Web Development', 'IT301'],
      ['Cloud Computing & DevOps', 'IT302'],
      ['Database Management Systems', 'IT303'],
      ['Machine Learning Techniques', 'IT304'],
      ['Computer Communication Networks', 'IT305'],
    ];

    for (const [sname, scode] of subjects) {
      const sRes = await client.query(`
        INSERT INTO subjects (subject_name, subject_code)
        VALUES ($1, $2)
        ON CONFLICT (subject_code) DO UPDATE SET subject_name = EXCLUDED.subject_name
        RETURNING id
      `, [sname, scode]);
      const subId = sRes.rows[0].id;

      await client.query(`
        INSERT INTO teacher_assignments (teacher_id, class_id, section_id, subject_id, academic_year_id)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT DO NOTHING
      `, [teacherId, classId, sectionId, subId, academicYearId]);
    }

    // 8. Fee Structures
    console.log('8. Seeding fee structures...');
    const tFeeRes = await client.query(`
      INSERT INTO fee_structures (academic_year_id, class_id, fee_name, amount, is_mandatory)
      VALUES ($1, $2, 'College Tuition Fees (Jun - Dec 2026-27)', 56000.00, true)
      RETURNING id
    `, [academicYearId, classId]);
    const tuitionFeeId = tFeeRes.rows[0].id;

    const vFeeRes = await client.query(`
      INSERT INTO fee_structures (academic_year_id, class_id, fee_name, amount, is_mandatory)
      VALUES ($1, $2, 'College Van / Transport Fees (Jun - Dec 2026-27)', 12000.00, true)
      RETURNING id
    `, [academicYearId, classId]);
    const vanFeeId = vFeeRes.rows[0].id;

    // 9. Read CSV and Insert Students & Parents
    console.log(`9. Reading CSV records from ${CSV_PATH}...`);
    const content = fs.readFileSync(CSV_PATH, 'utf-8');
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const headers = parseCSVLine(lines[0]).map((h) => h.trim());

    console.log(`Found ${lines.length - 1} records. Processing students and parents...`);
    const studentRecords = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] ? values[idx].trim() : '';
      });

      const regNo = row['Register No'];
      const fullName = row['Name as on certificate'];
      const dob = parseDob(row['Date of birth']);
      const gender = normalizeGender(row['Gender']);
      const bloodGroup = normalizeBlood(row['Blood group']);
      const address = row['Communication Address Line 1'] || 'Coimbatore, Tamil Nadu';
      const studentEmail = cleanEmail(row['User Email Id'], `${regNo.toLowerCase()}@skct.edu.in`);
      const studentPersonalEmail = cleanEmail(row['Email id'], studentEmail);
      const studentPhone = cleanPhone(row['Phone number'], '9876543210');

      // Parent details
      const fatherFname = row["Father's first name"] || '';
      const fatherLname = row["Father's last name"] || '';
      const fatherName = `${fatherFname} ${fatherLname}`.trim();
      const fatherPhone = cleanPhone(row["Father's phone"], studentPhone);
      const fatherEmail = cleanEmail(row["Father's email"], '');

      const motherPhone = cleanPhone(row["Mother's phone"], studentPhone);
      const motherEmail = cleanEmail(row["Mother's email"], '');

      let pName, pRel, pPhone, pEmail;
      if (fatherName && fatherName !== '-') {
        pName = fatherName;
        pRel = 'Father';
        pPhone = fatherPhone;
        pEmail = fatherEmail || motherEmail || `parent.${regNo.toLowerCase()}@skct.edu.in`;
      } else {
        pName = `Parent of ${fullName}`;
        pRel = 'Parent';
        pPhone = motherPhone || fatherPhone;
        pEmail = motherEmail || fatherEmail || `parent.${regNo.toLowerCase()}@skct.edu.in`;
      }

      const emergencyContact = fatherPhone || motherPhone || studentPhone;

      // A. Insert Student
      const studentRes = await client.query(`
        INSERT INTO students (
          admission_number, full_name, date_of_birth, gender,
          blood_group, address, admission_date, status, emergency_contact
        )
        VALUES ($1, $2, $3, $4, $5, $6, '2024-08-01', 'ACTIVE', $7)
        ON CONFLICT (admission_number) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          date_of_birth = EXCLUDED.date_of_birth,
          gender = EXCLUDED.gender,
          blood_group = EXCLUDED.blood_group,
          address = EXCLUDED.address,
          emergency_contact = EXCLUDED.emergency_contact
        RETURNING id
      `, [regNo, fullName, dob, gender, bloodGroup, address, emergencyContact]);
      const studentId = studentRes.rows[0].id;

      // B. Insert Enrollment
      const rollStr = String(i).padStart(2, '0');
      await client.query(`
        INSERT INTO student_enrollments (
          student_id, academic_year_id, class_id, section_id, roll_number, status
        )
        VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
        ON CONFLICT (student_id, academic_year_id) DO UPDATE SET
          class_id = EXCLUDED.class_id,
          section_id = EXCLUDED.section_id,
          roll_number = EXCLUDED.roll_number
      `, [studentId, academicYearId, classId, sectionId, rollStr]);

      // C. Student User Account
      const sUserRes = await client.query(`
        INSERT INTO users (full_name, email, password_hash, phone, status)
        VALUES ($1, $2, $3, $4, 'ACTIVE')
        ON CONFLICT (email) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone
        RETURNING id
      `, [fullName, studentEmail, DEFAULT_PASSWORD_HASH, studentPhone]);
      const studentUserId = sUserRes.rows[0].id;

      await client.query(`
        INSERT INTO user_roles (user_id, role_id, assigned_by)
        VALUES ($1, 6, $2)
        ON CONFLICT (user_id, role_id) DO NOTHING
      `, [studentUserId, adminId]);

      // D. Parent User Account
      const pUserRes = await client.query(`
        INSERT INTO users (full_name, email, password_hash, phone, status)
        VALUES ($1, $2, $3, $4, 'ACTIVE')
        ON CONFLICT (email) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone
        RETURNING id
      `, [pName, pEmail, DEFAULT_PASSWORD_HASH, pPhone]);
      const parentUserId = pUserRes.rows[0].id;

      await client.query(`
        INSERT INTO user_roles (user_id, role_id, assigned_by)
        VALUES ($1, 3, $2)
        ON CONFLICT (user_id, role_id) DO NOTHING
      `, [parentUserId, adminId]);

      // E. Parent Profile
      const parentRes = await client.query(`
        INSERT INTO parents (user_id, relationship)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO UPDATE SET relationship = EXCLUDED.relationship
        RETURNING id
      `, [parentUserId, pRel]);
      const parentProfileId = parentRes.rows[0].id;

      // F. Link Parent to Student
      await client.query(`
        INSERT INTO parent_students (
          parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave
        )
        VALUES ($1, $2, $3, true, true, true)
        ON CONFLICT (parent_id, student_id) DO NOTHING
      `, [parentProfileId, studentId, pRel]);

      // G. Student Invoices & Payments (Tuition & Van Fees)
      const regSuffix = regNo.replace(/[^0-9]/g, '').slice(-4) || String(i).padStart(4, '0');
      const invNumTuition = `INV-2026-T-${regSuffix}`;
      const invTRes = await client.query(`
        INSERT INTO student_invoices (
          student_id, invoice_number, issue_date, due_date, total_amount, status
        )
        VALUES ($1, $2, '2026-06-01', '2026-06-30', 56000.00, 'PAID')
        ON CONFLICT (invoice_number) DO NOTHING
        RETURNING id
      `, [studentId, invNumTuition]);

      if (invTRes.rows.length > 0) {
        const invTId = invTRes.rows[0].id;
        await client.query(`
          INSERT INTO invoice_items (invoice_id, fee_structure_id, description, amount)
          VALUES ($1, $2, 'College Tuition Fees (Jun - Dec 2026-27)', 56000.00)
        `, [invTId, tuitionFeeId]);
        await client.query(`
          INSERT INTO payments (invoice_id, amount, payment_method, transaction_reference, status, paid_at)
          VALUES ($1, 56000.00, 'ONLINE', $2, 'SUCCESS', '2026-06-10 10:30:00+05:30')
          ON CONFLICT (transaction_reference) DO NOTHING
        `, [invTId, `TXN-T-${regSuffix}`]);
      }

      const invNumVan = `INV-2026-V-${regSuffix}`;
      const invVRes = await client.query(`
        INSERT INTO student_invoices (
          student_id, invoice_number, issue_date, due_date, total_amount, status
        )
        VALUES ($1, $2, '2026-06-01', '2026-06-30', 12000.00, 'PAID')
        ON CONFLICT (invoice_number) DO NOTHING
        RETURNING id
      `, [studentId, invNumVan]);

      if (invVRes.rows.length > 0) {
        const invVId = invVRes.rows[0].id;
        await client.query(`
          INSERT INTO invoice_items (invoice_id, fee_structure_id, description, amount)
          VALUES ($1, $2, 'College Van / Transport Fees (Jun - Dec 2026-27)', 12000.00)
        `, [invVId, vanFeeId]);
        await client.query(`
          INSERT INTO payments (invoice_id, amount, payment_method, transaction_reference, status, paid_at)
          VALUES ($1, 12000.00, 'ONLINE', $2, 'SUCCESS', '2026-06-10 10:35:00+05:30')
          ON CONFLICT (transaction_reference) DO NOTHING
        `, [invVId, `TXN-V-${regSuffix}`]);
      }

      studentRecords.push({ id: studentId, name: fullName, regNo });
    }
    console.log(`Successfully enrolled all ${studentRecords.length} students!`);

    // 10. Generate Attendance Sessions & Student Records (June 2026 - October 2026)
    console.log('10. Generating academic attendance sessions and student logs...');
    const startDate = new Date(2026, 5, 1); // June 1, 2026
    const endDate = new Date(2026, 9, 25); // October 25, 2026

    let daysCount = 0;
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      if (d.getDay() !== 0) { // Skip Sundays
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;

        const sessRes = await client.query(`
          INSERT INTO attendance_sessions (section_id, attendance_date, period_number, marked_by)
          VALUES ($1, $2, 0, $3)
          ON CONFLICT (section_id, attendance_date, period_number) DO UPDATE SET marked_by = EXCLUDED.marked_by
          RETURNING id
        `, [sectionId, dateStr, teacherId]);

        const sessId = sessRes.rows[0].id;

        // Bulk insert records for this session
        const records = [];
        for (let sIdx = 0; sIdx < studentRecords.length; sIdx++) {
          const s = studentRecords[sIdx];
          const hashVal = (sIdx * 31 + d.getDate() * 17 + d.getMonth() * 7) % 100;
          let attStatus = 'PRESENT';
          if (hashVal > 94) attStatus = 'ABSENT';
          else if (hashVal > 88) attStatus = 'LATE';

          records.push(`('${sessId}', '${s.id}', '${attStatus}')`);
        }

        if (records.length > 0) {
          await client.query(`
            INSERT INTO attendance_records (session_id, student_id, status)
            VALUES ${records.join(', ')}
            ON CONFLICT (session_id, student_id) DO NOTHING
          `);
        }
        daysCount++;
      }
    }
    console.log(`Generated attendance logs across ${daysCount} college instructional days!`);

    await client.query('COMMIT');
    console.log('=== SKCT Database Import COMPLETED SUCCESSFULLY! ===');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Import failed with error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
