const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
  database: 'skct_database',
});

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Get HOD & Admin user
    const userRes = await client.query(`
      SELECT id, email, full_name FROM users
      WHERE email IN ('hod.it@skct.edu.in', 'admin@skct.edu.in')
    `);
    const hodUser = userRes.rows.find(u => u.email === 'hod.it@skct.edu.in') || userRes.rows[0];
    const adminUser = userRes.rows.find(u => u.email === 'admin@skct.edu.in') || userRes.rows[0];

    // Get teacher ID for HOD
    const teacherRes = await client.query(`
      SELECT id FROM teachers WHERE user_id = $1 LIMIT 1;
    `, [hodUser.id]);
    const teacherId = teacherRes.rows[0]?.id;

    // 2. Insert Announcements if none exist
    const annCount = await client.query('SELECT COUNT(*) FROM announcements');
    if (parseInt(annCount.rows[0].count, 10) === 0) {
      console.log('Seeding departmental announcements...');
      const announcements = [
        {
          title: 'Even Semester Academic Calendar & Day Order Schedule Released',
          message: 'The institutional academic calendar for Even Semester 2026-2027 is now published. Classes will follow Day Orders I through V across 84 working days starting 01-Dec-2026.',
          target_type: 'SCHOOL',
          created_by: hodUser.id,
        },
        {
          title: 'End Semester Autonomous Lab Exam Schedule',
          message: 'End Semester Practical Examinations for III Year IT (Section E) are scheduled for 01-Apr-2027 and 02-Apr-2027. Students must get laboratory records verified before the preparatory week.',
          target_type: 'SCHOOL',
          created_by: hodUser.id,
        },
        {
          title: 'KRISHNECS 2026 Department Technical Symposium',
          message: 'Registrations are open for KRISHNECS 2026 annual departmental project expo and coding hackathon. Cash prizes and certificates for top innovative solutions.',
          target_type: 'SCHOOL',
          created_by: hodUser.id,
        },
        {
          title: 'Technical Placement Drive & Mock Interview Series',
          message: 'Pre-final year IT students must attend the system design and technical interview mock sessions organized with alumni industry experts this weekend.',
          target_type: 'SCHOOL',
          created_by: adminUser.id,
        },
        {
          title: 'Faculty Course File & Outcome Attainment Review',
          message: 'All Information Technology faculty members are requested to submit continuous assessment metrics and outcome attainment sheets to the HOD office.',
          target_type: 'SCHOOL',
          created_by: hodUser.id,
        },
      ];

      for (const a of announcements) {
        await client.query(`
          INSERT INTO announcements (title, message, target_type, created_by, published_at)
          VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        `, [a.title, a.message, a.target_type, a.created_by]);
      }
      console.log('Inserted 5 announcements.');
    }

    // 3. Get Section E for III Year IT
    const secRes = await client.query(`
      SELECT sec.id, sec.class_id, c.class_name, sec.section_name
      FROM sections sec
      JOIN classes c ON sec.class_id = c.id
      WHERE c.class_name = 'III Year IT' AND sec.section_name = 'Section E'
      LIMIT 1;
    `);

    if (secRes.rows.length > 0) {
      const sectionE = secRes.rows[0];

      // Check if session exists for CURRENT_DATE
      const todaySessionRes = await client.query(`
        SELECT id FROM attendance_sessions
        WHERE section_id = $1 AND attendance_date = CURRENT_DATE
        LIMIT 1;
      `, [sectionE.id]);

      let sessionId;
      if (todaySessionRes.rows.length === 0) {
        console.log("Creating today's attendance session for Section E...");
        const newSession = await client.query(`
          INSERT INTO attendance_sessions (section_id, attendance_date, period_number, marked_by)
          VALUES ($1, CURRENT_DATE, 1, $2)
          RETURNING id;
        `, [sectionE.id, teacherId]);
        sessionId = newSession.rows[0].id;

        // Get all students enrolled in Section E
        const studentsRes = await client.query(`
          SELECT student_id FROM student_enrollments
          WHERE section_id = $1 AND status = 'ACTIVE'
          ORDER BY roll_number ASC;
        `, [sectionE.id]);

        console.log(`Recording attendance for ${studentsRes.rows.length} students in Section E...`);
        // We will mark:
        // ~88% PRESENT, ~6% ABSENT, ~6% LATE
        for (let i = 0; i < studentsRes.rows.length; i++) {
          const sId = studentsRes.rows[i].student_id;
          let status = 'PRESENT';
          if (i === 4 || i === 15 || i === 28 || i === 42) {
            status = 'ABSENT';
          } else if (i === 10 || i === 22 || i === 35) {
            status = 'LATE';
          }

          await client.query(`
            INSERT INTO attendance_records (session_id, student_id, status, remarks)
            VALUES ($1, $2, $3, $4)
          `, [sessionId, sId, status, status === 'LATE' ? 'Late arrival 10m' : null]);
        }
      } else {
        sessionId = todaySessionRes.rows[0].id;
        console.log("Today's session already exists for Section E:", sessionId);
      }
    }

    // 4. Create second section (II Year IT - Section A) for testing class switching
    const class2Res = await client.query(`
      SELECT id FROM classes WHERE class_name = 'II Year IT' LIMIT 1;
    `);

    let class2Id;
    let sec2Id;
    const ayRes = await client.query('SELECT id FROM academic_years WHERE is_current = true LIMIT 1');
    const ayId = ayRes.rows[0]?.id;

    if (class2Res.rows.length === 0) {
      console.log('Creating II Year IT class...');
      const nc = await client.query(`
        INSERT INTO classes (class_name, academic_year_id)
        VALUES ('II Year IT', $1)
        RETURNING id;
      `, [ayId]);
      class2Id = nc.rows[0].id;

      const ns = await client.query(`
        INSERT INTO sections (class_id, section_name)
        VALUES ($1, 'Section A')
        RETURNING id;
      `, [class2Id]);
      sec2Id = ns.rows[0].id;

      // Create students & enrollments for II Year IT (e.g. 40 students)
      console.log('Creating sample students and attendance for II Year IT...');
      for (let i = 1; i <= 40; i++) {
        const roll = `727825TUIT${String(i).padStart(3, '0')}`;
        const st = await client.query(`
          INSERT INTO students (admission_number, full_name, gender, status)
          VALUES ($1, $2, $3, 'ACTIVE')
          RETURNING id;
        `, [roll, `Student II-IT-${i}`, i % 2 === 0 ? 'MALE' : 'FEMALE']);

        await client.query(`
          INSERT INTO student_enrollments (student_id, class_id, section_id, academic_year_id, roll_number, status)
          VALUES ($1, $2, $3, $4, $5, 'ACTIVE');
        `, [st.rows[0].id, class2Id, sec2Id, ayId, String(i)]);
      }

      // Create today's attendance session for II Year IT
      const sess2 = await client.query(`
        INSERT INTO attendance_sessions (section_id, attendance_date, period_number, marked_by)
        VALUES ($1, CURRENT_DATE, 1, $2)
        RETURNING id;
      `, [sec2Id, teacherId]);

      const st2 = await client.query(`
        SELECT student_id FROM student_enrollments WHERE section_id = $1;
      `, [sec2Id]);

      for (let i = 0; i < st2.rows.length; i++) {
        let status = 'PRESENT';
        if (i === 3 || i === 12) status = 'ABSENT';
        else if (i === 7 || i === 25) status = 'LATE';

        await client.query(`
          INSERT INTO attendance_records (session_id, student_id, status)
          VALUES ($1, $2, $3)
        `, [sess2.rows[0].id, st2.rows[i].student_id, status]);
      }
    }

    await client.query('COMMIT');
    console.log('Successfully seeded HOD dashboard data in skct_database.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error seeding HOD data:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
