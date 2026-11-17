const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
  database: 'skct_database',
});

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('--- Starting SKCT Timetable and Faculty Mapping Seed ---');

    // 1. Academic Year
    const ayRes = await client.query(`
      SELECT id FROM academic_years WHERE is_current = true LIMIT 1;
    `);
    if (ayRes.rows.length === 0) {
      throw new Error('Current academic year not found.');
    }
    const academicYearId = ayRes.rows[0].id;
    console.log('Academic Year ID:', academicYearId);

    // 2. Class III Year IT
    let classRes = await client.query(`
      SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1;
    `);
    let classId;
    if (classRes.rows.length === 0) {
      const newClass = await client.query(`
        INSERT INTO classes (academic_year_id, class_name)
        VALUES ($1, 'III Year IT')
        RETURNING id;
      `, [academicYearId]);
      classId = newClass.rows[0].id;
    } else {
      classId = classRes.rows[0].id;
    }
    console.log('III Year IT Class ID:', classId);

    // 3. Faculty List & Users
    const defaultPassword = 'AdminSKCT@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    const facultyData = [
      {
        fullName: 'Dr G Edwin Prem Kumar',
        email: 'edwinpremkumar.it@skct.edu.in',
        phone: '9842200001',
        empNo: 'SKCT-FAC-IT-02',
        role: 'TEACHER',
      },
      {
        fullName: 'Mr A M Ratheeshkumar',
        email: 'ratheeshkumar.it@skct.edu.in',
        phone: '9842200002',
        empNo: 'SKCT-FAC-IT-03',
        role: 'TEACHER',
      },
      {
        fullName: 'Mr Mouneesh',
        email: 'mouneesh.bytexl@skct.edu.in',
        phone: '9842200003',
        empNo: 'SKCT-FAC-IT-04',
        role: 'TEACHER',
      },
      {
        fullName: 'Mr Crown',
        email: 'crown.bytexl@skct.edu.in',
        phone: '9842200004',
        empNo: 'SKCT-FAC-IT-05',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms Vaishnavi',
        email: 'vaishnavi.bytexl@skct.edu.in',
        phone: '9842200005',
        empNo: 'SKCT-FAC-IT-06',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms. B Narmatha',
        email: 'narmadha@skct.edu.in',
        phone: '9842200007',
        empNo: 'SKCT-FAC-IT-07',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms S Saranya',
        email: 'saranya.it@skct.edu.in',
        phone: '9842200008',
        empNo: 'SKCT-FAC-IT-08',
        role: 'TEACHER',
      },
      {
        fullName: 'Mr Guranna',
        email: 'guranna@skct.edu.in',
        phone: '9842200009',
        empNo: 'SKCT-FAC-IT-09',
        role: 'TEACHER',
      },
      {
        fullName: 'Mr Anandhkumar',
        email: 'anandhkumar@skct.edu.in',
        phone: '9842200010',
        empNo: 'SKCT-FAC-IT-10',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms. K. Mythili',
        email: 'mythili.it@skct.edu.in',
        phone: '9842200011',
        empNo: 'SKCT-FAC-IT-11',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms. G Vidyasree',
        email: 'vidyasree.it@skct.edu.in',
        phone: '9842200012',
        empNo: 'SKCT-FAC-IT-12',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms A Raihana',
        email: 'raihana.it@skct.edu.in',
        phone: '9842200013',
        empNo: 'SKCT-FAC-IT-13',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms K Sindhuja',
        email: 'sindhuja.it@skct.edu.in',
        phone: '9842200014',
        empNo: 'SKCT-FAC-IT-14',
        role: 'TEACHER',
      },
      {
        fullName: 'Ms S Malathi',
        email: 'malathi.it@skct.edu.in',
        phone: '9842200015',
        empNo: 'SKCT-FAC-IT-15',
        role: 'TEACHER',
      },
    ];

    const teacherMap = {}; // email -> teacher_id

    // Also get existing teachers (like Dr T Rajesh Kumar and Dr. M. Sangeetha)
    const existingTeachers = await client.query(`
      SELECT t.id AS teacher_id, u.id AS user_id, u.email, u.full_name
      FROM teachers t
      JOIN users u ON t.user_id = u.id;
    `);
    for (const et of existingTeachers.rows) {
      teacherMap[et.email.toLowerCase()] = et.teacher_id;
      teacherMap[et.full_name] = et.teacher_id;
    }

    for (const f of facultyData) {
      const emailLower = f.email.toLowerCase();
      let uRes = await client.query('SELECT id FROM users WHERE LOWER(email) = $1', [emailLower]);
      let userId;
      if (uRes.rows.length === 0) {
        const insUser = await client.query(`
          INSERT INTO users (full_name, email, password_hash, phone, status)
          VALUES ($1, $2, $3, $4, 'ACTIVE')
          RETURNING id;
        `, [f.fullName, emailLower, passwordHash, f.phone]);
        userId = insUser.rows[0].id;

        // Assign TEACHER role (role_id = 2)
        await client.query(`
          INSERT INTO user_roles (user_id, role_id)
          VALUES ($1, 2)
          ON CONFLICT DO NOTHING;
        `, [userId]);
      } else {
        userId = uRes.rows[0].id;
        await client.query(`
          UPDATE users SET password_hash = $1 WHERE id = $2;
        `, [passwordHash, userId]);
      }

      // Check teacher record
      let tRes = await client.query('SELECT id FROM teachers WHERE user_id = $1', [userId]);
      let teacherId;
      if (tRes.rows.length === 0) {
        const insTeacher = await client.query(`
          INSERT INTO teachers (user_id, employee_number, department, status)
          VALUES ($1, $2, 'Information Technology', 'ACTIVE')
          RETURNING id;
        `, [userId, f.empNo]);
        teacherId = insTeacher.rows[0].id;
      } else {
        teacherId = tRes.rows[0].id;
      }

      teacherMap[emailLower] = teacherId;
      teacherMap[f.fullName] = teacherId;
      console.log(`Teacher seeded: ${f.fullName} (${f.email}) => Teacher ID: ${teacherId}`);
    }

    // 4. Sections: Section E and Section G
    // Section E
    let secERes = await client.query(`
      SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section E' LIMIT 1;
    `, [classId]);
    let sectionEId;
    if (secERes.rows.length === 0) {
      const insSecE = await client.query(`
        INSERT INTO sections (class_id, section_name, class_teacher_id)
        VALUES ($1, 'Section E', $2)
        RETURNING id;
      `, [classId, teacherMap['edwinpremkumar.it@skct.edu.in']]);
      sectionEId = insSecE.rows[0].id;
    } else {
      sectionEId = secERes.rows[0].id;
    }
    console.log('Section E ID:', sectionEId);

    // Section G
    let secGRes = await client.query(`
      SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section G' LIMIT 1;
    `, [classId]);
    let sectionGId;
    if (secGRes.rows.length === 0) {
      const insSecG = await client.query(`
        INSERT INTO sections (class_id, section_name, class_teacher_id)
        VALUES ($1, 'Section G', $2)
        RETURNING id;
      `, [classId, teacherMap['narmadha@skct.edu.in']]);
      sectionGId = insSecG.rows[0].id;
    } else {
      sectionGId = secGRes.rows[0].id;
      // Update class teacher to Narmatha if not set
      await client.query(`
        UPDATE sections SET class_teacher_id = $1 WHERE id = $2 AND class_teacher_id IS NULL;
      `, [teacherMap['narmadha@skct.edu.in'], sectionGId]);
    }
    console.log('Section G ID:', sectionGId);

    // 5. Subjects
    const subjectsData = [
      { code: '23IT502', name: 'Applied Cryptography', acronym: 'AC' },
      { code: '23ITC03', name: 'Distributed Computing', acronym: 'DC' },
      { code: '23CS502', name: 'Software Testing', acronym: 'ST' },
      { code: '23CS504', name: 'Cloud Infrastructure and Services Management', acronym: 'CISM' },
      { code: '23IT505', name: 'Application Development', acronym: 'AD' },
      { code: 'TWM', name: 'Tutor Ward Meet / Training', acronym: 'TWM' },
      { code: 'PE1', name: 'Professional Elective – I (NPTEL)', acronym: 'PE1' },
      { code: 'PE2', name: 'Professional Elective – II (NPTEL)', acronym: 'PE2' },
    ];

    const subjectMap = {}; // code or acronym -> subject_id
    for (const sub of subjectsData) {
      let subRes = await client.query(`
        SELECT id FROM subjects WHERE subject_code = $1 LIMIT 1;
      `, [sub.code]);
      let subjectId;
      if (subRes.rows.length === 0) {
        const insSub = await client.query(`
          INSERT INTO subjects (subject_code, subject_name, description, status)
          VALUES ($1, $2, $3, 'ACTIVE')
          RETURNING id;
        `, [sub.code, sub.name, `Semester V Course: ${sub.name} (${sub.acronym})`]);
        subjectId = insSub.rows[0].id;
      } else {
        subjectId = subRes.rows[0].id;
      }
      subjectMap[sub.code] = subjectId;
      subjectMap[sub.acronym] = subjectId;
      console.log(`Subject: ${sub.code} (${sub.acronym}) => Subject ID: ${subjectId}`);
    }

    // 6. Teacher Assignments (Primary & Co-Teachers)
    // Helper to insert or get teacher_assignment
    async function getOrCreateAssignment(teacherId, sId, subId) {
      let aRes = await client.query(`
        SELECT id FROM teacher_assignments
        WHERE teacher_id = $1 AND section_id = $2 AND subject_id = $3
        LIMIT 1;
      `, [teacherId, sId, subId]);
      if (aRes.rows.length > 0) return aRes.rows[0].id;

      const ins = await client.query(`
        INSERT INTO teacher_assignments (teacher_id, class_id, section_id, subject_id, academic_year_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id;
      `, [teacherId, classId, sId, subId, academicYearId]);
      return ins.rows[0].id;
    }

    // Assign Section E
    const assignE_AC = await getOrCreateAssignment(teacherMap['edwinpremkumar.it@skct.edu.in'], sectionEId, subjectMap['AC']);
    const assignE_DC = await getOrCreateAssignment(teacherMap['ratheeshkumar.it@skct.edu.in'], sectionEId, subjectMap['DC']);
    const assignE_ST = await getOrCreateAssignment(teacherMap['mouneesh.bytexl@skct.edu.in'], sectionEId, subjectMap['ST']);
    const assignE_CISM = await getOrCreateAssignment(teacherMap['crown.bytexl@skct.edu.in'], sectionEId, subjectMap['CISM']);
    const assignE_AD = await getOrCreateAssignment(teacherMap['vaishnavi.bytexl@skct.edu.in'], sectionEId, subjectMap['AD']);
    const assignE_TWM = await getOrCreateAssignment(teacherMap['hod.it@skct.edu.in'], sectionEId, subjectMap['TWM']);

    // Co-teachers for Section E
    await getOrCreateAssignment(teacherMap['mythili.it@skct.edu.in'], sectionEId, subjectMap['ST']);
    await getOrCreateAssignment(teacherMap['vidyasree.it@skct.edu.in'], sectionEId, subjectMap['ST']);
    await getOrCreateAssignment(teacherMap['ratheeshkumar.it@skct.edu.in'], sectionEId, subjectMap['ST']);
    await getOrCreateAssignment(teacherMap['raihana.it@skct.edu.in'], sectionEId, subjectMap['CISM']);
    await getOrCreateAssignment(teacherMap['narmadha@skct.edu.in'], sectionEId, subjectMap['CISM']);
    await getOrCreateAssignment(teacherMap['sindhuja.it@skct.edu.in'], sectionEId, subjectMap['AD']);
    await getOrCreateAssignment(teacherMap['malathi.it@skct.edu.in'], sectionEId, subjectMap['AD']);

    // Assign Section G
    const assignG_AC = await getOrCreateAssignment(teacherMap['narmadha@skct.edu.in'], sectionGId, subjectMap['AC']);
    const assignG_DC = await getOrCreateAssignment(teacherMap['saranya.it@skct.edu.in'], sectionGId, subjectMap['DC']);
    const assignG_ST = await getOrCreateAssignment(teacherMap['guranna@skct.edu.in'], sectionGId, subjectMap['ST']);
    const assignG_CISM = await getOrCreateAssignment(teacherMap['mouneesh.bytexl@skct.edu.in'], sectionGId, subjectMap['CISM']);
    const assignG_AD = await getOrCreateAssignment(teacherMap['vaishnavi.bytexl@skct.edu.in'], sectionGId, subjectMap['AD']);
    const assignG_TWM = await getOrCreateAssignment(teacherMap['anandhkumar@skct.edu.in'], sectionGId, subjectMap['TWM']);

    // Co-teachers for Section G
    await getOrCreateAssignment(teacherMap['narmadha@skct.edu.in'], sectionGId, subjectMap['ST']);
    await getOrCreateAssignment(teacherMap['guranna@skct.edu.in'], sectionGId, subjectMap['CISM']);

    console.log('Teacher assignments created successfully for Section E and Section G.');

    // 7. Clear old timetable entries for Section E and Section G to cleanly seed accurate schedule
    await client.query(`
      DELETE FROM timetable_entries
      WHERE teacher_assignment_id IN (
        SELECT id FROM teacher_assignments WHERE section_id IN ($1, $2)
      );
    `, [sectionEId, sectionGId]);

    // Period timings definition
    const periodTimings = [
      { period: 1, start: '08:15:00', end: '09:15:00' },
      { period: 2, start: '09:15:00', end: '10:15:00' },
      { period: 3, start: '10:45:00', end: '11:45:00' },
      { period: 4, start: '11:45:00', end: '12:45:00' },
      { period: 5, start: '13:45:00', end: '14:45:00' },
    ];

    // Section E Grid (DayOrder I - V = Day 1 - 5)
    const timetableE = {
      1: ['AC', 'AD', 'AD', 'AC', 'DC'],
      2: ['ST', 'ST', 'CISM', 'CISM', 'AC'],
      3: ['AD', 'AD', 'ST', 'ST', 'DC'],
      4: ['DC', 'AC', 'DC', 'AC', 'TWM'],
      5: ['CISM', 'CISM', 'AC', 'DC', 'ST'],
    };

    const assignmentMapE = {
      'AC': assignE_AC,
      'DC': assignE_DC,
      'ST': assignE_ST,
      'CISM': assignE_CISM,
      'AD': assignE_AD,
      'TWM': assignE_TWM,
    };

    let countE = 0;
    for (let day = 1; day <= 5; day++) {
      const periods = timetableE[day];
      for (let pIdx = 0; pIdx < 5; pIdx++) {
        const acronym = periods[pIdx];
        const assignId = assignmentMapE[acronym];
        const timing = periodTimings[pIdx];
        const room = acronym === 'AD' || acronym === 'ST' ? 'IT-Lab 1' : 'IT-LH-301';

        await client.query(`
          INSERT INTO timetable_entries
            (teacher_assignment_id, day_of_week, period_number, start_time, end_time, room_name)
          VALUES ($1, $2, $3, $4, $5, $6);
        `, [assignId, day, timing.period, timing.start, timing.end, room]);
        countE++;
      }
    }
    console.log(`Seeded ${countE} timetable entries for Section E.`);

    // Section G Grid (DayOrder I - V = Day 1 - 5)
    const timetableG = {
      1: ['ST', 'ST', 'DC', 'AC', 'AC'],
      2: ['AD', 'AD', 'AC', 'AC', 'ST'],
      3: ['CISM', 'CISM', 'ST', 'ST', 'DC'],
      4: ['AC', 'DC', 'CISM', 'CISM', 'TWM'],
      5: ['AC', 'DC', 'AD', 'AD', 'DC'],
    };

    const assignmentMapG = {
      'AC': assignG_AC,
      'DC': assignG_DC,
      'ST': assignG_ST,
      'CISM': assignG_CISM,
      'AD': assignG_AD,
      'TWM': assignG_TWM,
    };

    let countG = 0;
    for (let day = 1; day <= 5; day++) {
      const periods = timetableG[day];
      for (let pIdx = 0; pIdx < 5; pIdx++) {
        const acronym = periods[pIdx];
        const assignId = assignmentMapG[acronym];
        const timing = periodTimings[pIdx];
        const room = acronym === 'AD' || acronym === 'ST' ? 'IT-Lab 2' : 'IT-LH-302';

        await client.query(`
          INSERT INTO timetable_entries
            (teacher_assignment_id, day_of_week, period_number, start_time, end_time, room_name)
          VALUES ($1, $2, $3, $4, $5, $6);
        `, [assignId, day, timing.period, timing.start, timing.end, room]);
        countG++;
      }
    }
    console.log(`Seeded ${countG} timetable entries for Section G.`);

    await client.query('COMMIT');
    console.log('--- Successfully completed SKCT Timetable and Faculty Mapping Seed! ---');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed Error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
