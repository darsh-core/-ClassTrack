/**
 * Baseline Seed Script for ViviDarsh Public School
 * Populates missing roles and initial active administrator + role users
 * if they do not yet exist, respecting all schema constraints and foreign keys.
 */

const bcrypt = require('bcrypt');
const { templatePool } = require('./database');

async function seedInitialData() {
  const client = await templatePool.connect();

  try {
    await client.query('BEGIN');

    // 1. Ensure PRINCIPAL and STUDENT roles exist in roles table
    const rolesToAdd = [
      { id: 5, code: 'PRINCIPAL', name: 'Principal', desc: 'School executive and academic administrator' },
      { id: 6, code: 'STUDENT', name: 'Student', desc: 'Enrolled student' },
    ];

    for (const r of rolesToAdd) {
      await client.query(
        `INSERT INTO roles (id, role_code, role_name, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (role_code) DO NOTHING`,
        [r.id, r.code, r.name, r.desc]
      );
    }

    // 2. Check if admin user already exists
    const adminCheck = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      ['vividarshadmin@example.com']
    );

    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@Lytic2026!';
    const passwordHash = await bcrypt.hash(defaultPassword, 12);

    let adminUserId;
    if (adminCheck.rows.length === 0) {
      const userRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
         VALUES ($1, $2, $3, $4, 'ACTIVE', NOW())
         RETURNING id`,
        ['ViviDarsh Administrator', 'vividarshadmin@example.com', passwordHash, '9876543210']
      );
      adminUserId = userRes.rows[0].id;

      // Assign SCHOOL_ADMIN role (id: 1)
      await client.query(
        `INSERT INTO user_roles (user_id, role_id)
         VALUES ($1, 1)
         ON CONFLICT DO NOTHING`,
        [adminUserId]
      );
      console.log('Seeded initial School Administrator user: vividarshadmin@example.com');
    } else {
      adminUserId = adminCheck.rows[0].id;
    }

    // 3. Ensure baseline Academic Year exists
    let academicYearId;
    const ayRes = await client.query(
      `SELECT id FROM academic_years WHERE name = '2026-2027'`
    );
    if (ayRes.rows.length === 0) {
      const newAy = await client.query(
        `INSERT INTO academic_years (name, start_date, end_date, is_current)
         VALUES ('2026-2027', '2026-06-01', '2027-04-30', true)
         RETURNING id`
      );
      academicYearId = newAy.rows[0].id;
    } else {
      academicYearId = ayRes.rows[0].id;
    }

    // 4. Ensure baseline Subjects exist
    const subjects = [
      { code: 'MATH10', name: 'Mathematics' },
      { code: 'SCI10', name: 'Science' },
      { code: 'ENG10', name: 'English' },
      { code: 'SOC10', name: 'Social Studies' },
    ];
    const subjectMap = {};
    for (const sub of subjects) {
      const subRes = await client.query(
        `INSERT INTO subjects (subject_code, subject_name)
         VALUES ($1, $2)
         ON CONFLICT (subject_code) DO UPDATE SET subject_name = EXCLUDED.subject_name
         RETURNING id, subject_code`,
        [sub.code, sub.name]
      );
      subjectMap[sub.code] = subRes.rows[0].id;
    }

    // 5. Ensure baseline Class exists
    let classId;
    const classRes = await client.query(
      `SELECT id FROM classes WHERE academic_year_id = $1 AND class_name = 'Class 10'`,
      [academicYearId]
    );
    if (classRes.rows.length === 0) {
      const newClass = await client.query(
        `INSERT INTO classes (academic_year_id, class_name)
         VALUES ($1, 'Class 10')
         RETURNING id`,
        [academicYearId]
      );
      classId = newClass.rows[0].id;
    } else {
      classId = classRes.rows[0].id;
    }

    // 6. Ensure Teacher user exists for demo testing
    const teacherEmail = 'teacher.sharma@example.com';
    const teacherCheck = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      [teacherEmail]
    );
    let teacherUserId;
    let teacherId;

    if (teacherCheck.rows.length === 0) {
      const tUserRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
         VALUES ('Ananya Sharma', $1, $2, '9876500001', 'ACTIVE', NOW())
         RETURNING id`,
        [teacherEmail, passwordHash]
      );
      teacherUserId = tUserRes.rows[0].id;

      // Assign TEACHER role (id: 2)
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         VALUES ($1, 2, $2)
         ON CONFLICT DO NOTHING`,
        [teacherUserId, adminUserId]
      );

      const tRes = await client.query(
        `INSERT INTO teachers (user_id, employee_number, department, joining_date, status)
         VALUES ($1, 'EMP001', 'Science & Mathematics', '2025-06-01', 'ACTIVE')
         RETURNING id`,
        [teacherUserId]
      );
      teacherId = tRes.rows[0].id;
      console.log('Seeded initial Teacher user:', teacherEmail);
    } else {
      teacherUserId = teacherCheck.rows[0].id;
      const tRes = await client.query(`SELECT id FROM teachers WHERE user_id = $1`, [teacherUserId]);
      teacherId = tRes.rows[0]?.id;
    }

    // 7. Ensure Section exists with assigned class teacher
    let sectionId;
    const sectionRes = await client.query(
      `SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section A'`,
      [classId]
    );
    if (sectionRes.rows.length === 0) {
      const newSection = await client.query(
        `INSERT INTO sections (class_id, section_name, class_teacher_id)
         VALUES ($1, 'Section A', $2)
         RETURNING id`,
        [classId, teacherId]
      );
      sectionId = newSection.rows[0].id;
    } else {
      sectionId = sectionRes.rows[0].id;
    }

    // 8. Ensure Teacher Assignment exists
    if (teacherId && classId && sectionId && subjectMap['MATH10']) {
      await client.query(
        `INSERT INTO teacher_assignments (teacher_id, class_id, section_id, subject_id, academic_year_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (teacher_id, section_id, subject_id) DO NOTHING`,
        [teacherId, classId, sectionId, subjectMap['MATH10'], academicYearId]
      );
    }

    // 9. Ensure Student and Parent exist for testing
    const parentEmail = 'parent.patel@example.com';
    const parentCheck = await client.query(`SELECT id FROM users WHERE email = $1`, [parentEmail]);
    let parentUserId;
    let parentId;

    if (parentCheck.rows.length === 0) {
      const pUserRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
         VALUES ('Rajesh Patel', $1, $2, '9876500002', 'ACTIVE', NOW())
         RETURNING id`,
        [parentEmail, passwordHash]
      );
      parentUserId = pUserRes.rows[0].id;

      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         VALUES ($1, 3, $2)
         ON CONFLICT DO NOTHING`,
        [parentUserId, adminUserId]
      );

      const pRes = await client.query(
        `INSERT INTO parents (user_id, relationship)
         VALUES ($1, 'Father')
         RETURNING id`,
        [parentUserId]
      );
      parentId = pRes.rows[0].id;
    } else {
      parentUserId = parentCheck.rows[0].id;
      const pRes = await client.query(`SELECT id FROM parents WHERE user_id = $1`, [parentUserId]);
      parentId = pRes.rows[0]?.id;
    }

    // Student user & student record
    const studentAdmission = 'VD2026-001';
    const studentCheck = await client.query(
      `SELECT id FROM students WHERE admission_number = $1`,
      [studentAdmission]
    );
    let studentId;

    if (studentCheck.rows.length === 0) {
      const sRes = await client.query(
        `INSERT INTO students (admission_number, full_name, date_of_birth, gender, address, admission_date, status)
         VALUES ($1, 'Aarav Patel', '2010-08-15', 'Male', '123 Park Avenue, City', '2026-06-01', 'ACTIVE')
         RETURNING id`,
        [studentAdmission]
      );
      studentId = sRes.rows[0].id;

      // Link student enrollment
      await client.query(
        `INSERT INTO student_enrollments (student_id, academic_year_id, class_id, section_id, roll_number, status)
         VALUES ($1, $2, $3, $4, '101', 'ACTIVE')
         ON CONFLICT (student_id, academic_year_id) DO NOTHING`,
        [studentId, academicYearId, classId, sectionId]
      );

      // Link parent to student
      if (parentId) {
        await client.query(
          `INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave)
           VALUES ($1, $2, 'Father', true, true, true)
           ON CONFLICT DO NOTHING`,
          [parentId, studentId]
        );
      }
    }

    // 10. Ensure Accountant user exists for testing
    const accountantEmail = 'accountant@example.com';
    const accountantCheck = await client.query(`SELECT id FROM users WHERE email = $1`, [accountantEmail]);
    if (accountantCheck.rows.length === 0) {
      const aUserRes = await client.query(
        `INSERT INTO users (full_name, email, password_hash, phone, status, email_verified_at)
         VALUES ('Suresh Verma', $1, $2, '9876500003', 'ACTIVE', NOW())
         RETURNING id`,
        [accountantEmail, passwordHash]
      );
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         VALUES ($1, 4, $2)
         ON CONFLICT DO NOTHING`,
        [aUserRes.rows[0].id, adminUserId]
      );
    }

    // 11. Baseline School Settings
    await client.query(
      `INSERT INTO school_settings (setting_key, setting_value, updated_by)
       VALUES ('general', $1, $2)
       ON CONFLICT (setting_key) DO NOTHING`,
      [
        JSON.stringify({
          schoolName: 'ViviDarsh Public School',
          schoolCode: 'VIVIDARSH001',
          contactEmail: 'vividarshadmin@example.com',
          phone: '9876543210',
          address: '42 Knowledge Park, Tech Valley',
          affiliationNumber: 'CBSE-2026-9901',
        }),
        adminUserId,
      ]
    );

    await client.query('COMMIT');
    console.log('Seed completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed transaction failed:', err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { seedInitialData };

if (require.main === module) {
  seedInitialData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
