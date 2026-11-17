const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
  database: 'skct_database',
});

// Sample realistic names for 60 students in Section G
const sectionGStudentNames = [
  'Aadhish S', 'Aakash R', 'Aarthy M', 'Abarna K', 'Abishek Kumar P',
  'Aditya Vikram G', 'Ajay Prasath R', 'Akshaya S', 'Amirtha Varshini B', 'Anand Babu M',
  'Ananya S', 'Anirudh K', 'Anitha P', 'Aravind Swamy V', 'Archana Devi N',
  'Ashwin Kumar S', 'Balaji R', 'Bhavadharani M', 'Bhuvaneshwari K', 'Chandru P',
  'Deepak Raj G', 'Dhanush Kumar S', 'Divya Bharathi R', 'Ganesh Moorthy K', 'Gayathri M',
  'Gokul Nath V', 'Gowtham K', 'Hariprasad S', 'Hemalatha R', 'Indrajith M',
  'Janani S', 'Jeeva Anand K', 'Kabilan P', 'Karthikeyan M', 'Kavya S',
  'Keerthana R', 'Kishore Kumar G', 'Lavanya M', 'Logeshwaran S', 'Manoj Kumar P',
  'Meena Kumari K', 'Mohamed Riyaz A', 'Monisha S', 'Muralidharan R', 'Nandhini P',
  'Naveen Raj K', 'Nithya Shree S', 'Pavithra M', 'Pradeep Kumar G', 'Praveen S',
  'Priyadharshini R', 'Rahul K', 'Rajeshwari M', 'Ram Prasath S', 'Rithika P',
  'Sabari Nathan K', 'Sandhiya S', 'Sanjay Kumar M', 'Santhosh R', 'Saranya Devi P'
];

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('--- Starting Section G Roster and Day Order Attendance Seed ---');

    // 1. Get Class III Year IT, Section E and Section G
    const classRes = await client.query(`SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1;`);
    const classId = classRes.rows[0].id;

    const secERes = await client.query(`SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section E';`, [classId]);
    const sectionEId = secERes.rows[0].id;

    const secGRes = await client.query(`SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section G';`, [classId]);
    const sectionGId = secGRes.rows[0].id;

    const ayRes = await client.query(`SELECT id FROM academic_years WHERE is_current = true LIMIT 1;`);
    const academicYearId = ayRes.rows[0].id;

    console.log(`Class ID: ${classId}, Sec E ID: ${sectionEId}, Sec G ID: ${sectionGId}`);

    // 2. Enroll 60 students in Section G if not already enrolled
    const existingG = await client.query(`
      SELECT count(*) FROM student_enrollments WHERE section_id = $1;
    `, [sectionGId]);
    
    if (parseInt(existingG.rows[0].count, 10) === 0) {
      console.log('Enrolling 60 students for Section G...');
      for (let i = 0; i < sectionGStudentNames.length; i++) {
        const rollNum = String(i + 1).padStart(2, '0');
        const admNum = `727824TUIT${String(101 + i).padStart(3, '0')}`;
        const name = sectionGStudentNames[i];
        const gender = (name.includes('shree') || name.includes('Devi') || name.includes('priya') || name.includes('shini') || name.includes('Janani') || name.includes('Lavanya') || name.includes('Kavya') || name.includes('Divya') || name.includes('Gayathri') || name.includes('Ananya') || name.includes('Aarthy') || name.includes('Abarna') || name.includes('Archana') || name.includes('Bhavadharani') || name.includes('Bhuvaneshwari') || name.includes('Hemalatha') || name.includes('Meena') || name.includes('Monisha') || name.includes('Nandhini') || name.includes('Nithya') || name.includes('Pavithra') || name.includes('Rajeshwari') || name.includes('Rithika') || name.includes('Sandhiya') || name.includes('Saranya')) ? 'FEMALE' : 'MALE';

        // Insert student
        const stuRes = await client.query(`
          INSERT INTO students (admission_number, full_name, date_of_birth, gender, admission_date, status)
          VALUES ($1, $2, '2005-05-15', $3, '2024-08-01', 'ACTIVE')
          ON CONFLICT (admission_number) DO UPDATE SET full_name = EXCLUDED.full_name
          RETURNING id;
        `, [admNum, name, gender]);
        const studentId = stuRes.rows[0].id;

        // Insert enrollment
        await client.query(`
          INSERT INTO student_enrollments (student_id, class_id, section_id, academic_year_id, roll_number, status)
          VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
          ON CONFLICT (student_id, academic_year_id) DO UPDATE SET section_id = EXCLUDED.section_id, roll_number = EXCLUDED.roll_number;
        `, [studentId, classId, sectionGId, academicYearId, rollNum]);
      }
      console.log('Successfully enrolled 60 students in Section G.');
    } else {
      console.log(`Section G already has ${existingG.rows[0].count} enrolled students.`);
    }

    // Fetch student IDs for Section E and Section G
    const studentsERes = await client.query(`
      SELECT s.id, s.full_name, se.roll_number 
      FROM student_enrollments se 
      JOIN students s ON se.student_id = s.id 
      WHERE se.section_id = $1 AND se.status = 'ACTIVE'
      ORDER BY se.roll_number ASC;
    `, [sectionEId]);
    const studentsE = studentsERes.rows;

    const studentsGRes = await client.query(`
      SELECT s.id, s.full_name, se.roll_number 
      FROM student_enrollments se 
      JOIN students s ON se.student_id = s.id 
      WHERE se.section_id = $1 AND se.status = 'ACTIVE'
      ORDER BY se.roll_number ASC;
    `, [sectionGId]);
    const studentsG = studentsGRes.rows;

    console.log(`Loaded ${studentsE.length} students for Sec E, ${studentsG.length} students for Sec G.`);

    // 3. Helper to mark attendance for a section, date, period, and teacher
    async function markPeriodAttendance(secId, date, periodNumber, teacherId, studentsList, absentIndices = [3, 7], lateIndices = [12]) {
      // Upsert attendance session
      const sessRes = await client.query(`
        INSERT INTO attendance_sessions (section_id, attendance_date, period_number, marked_by)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (section_id, attendance_date, period_number)
        DO UPDATE SET marked_by = EXCLUDED.marked_by
        RETURNING id;
      `, [secId, date, periodNumber, teacherId]);
      const sessionId = sessRes.rows[0].id;

      // Upsert student attendance records
      for (let idx = 0; idx < studentsList.length; idx++) {
        const student = studentsList[idx];
        let status = 'PRESENT';
        let remarks = null;
        if (absentIndices.includes(idx)) {
          status = 'ABSENT';
          remarks = 'Absent in period';
        } else if (lateIndices.includes(idx)) {
          status = 'LATE';
          remarks = 'Late entry';
        }

        await client.query(`
          INSERT INTO attendance_records (session_id, student_id, status, remarks, updated_at)
          VALUES ($1, $2, $3, $4, NOW())
          ON CONFLICT (session_id, student_id)
          DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, updated_at = NOW();
        `, [sessionId, student.id, status, remarks]);
      }
      return sessionId;
    }

    // 4. Map of Day Orders to Roman Numerals
    const romanToDayNum = { 'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5 };

    // Fetch timetable entries for both sections
    const entriesRes = await client.query(`
      SELECT te.id, te.day_of_week, te.day_order, te.period_number,
             ta.section_id, ta.teacher_id, sub.subject_code, sub.subject_name
      FROM timetable_entries te
      JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
      JOIN subjects sub ON ta.subject_id = sub.id
      WHERE ta.section_id IN ($1, $2)
      ORDER BY ta.section_id, te.day_of_week, te.period_number;
    `, [sectionEId, sectionGId]);

    const timetableMap = {}; // `${section_id}_${day_order}_${period_number}` -> { teacher_id, subject_code }
    for (const row of entriesRes.rows) {
      const key = `${row.section_id}_${row.day_order}_${row.period_number}`;
      timetableMap[key] = row;
    }

    // 5. Select working days to mark attendance for
    // First 5 working days of Even Semester (01-Dec-2026 to 05-Dec-2026) + Today (2026-11-16)
    const datesToMark = [
      { date: '2026-11-16', dayOrder: 'V', note: "Today (16-Nov-2026)" },
      { date: '2026-12-01', dayOrder: 'V', note: "W2 - 01-Dec-2026 (Day Order V)" },
      { date: '2026-12-02', dayOrder: 'I', note: "W3 - 02-Dec-2026 (Day Order I)" },
      { date: '2026-12-03', dayOrder: 'II', note: "W4 - 03-Dec-2026 (Day Order II)" },
      { date: '2026-12-04', dayOrder: 'III', note: "W5 - 04-Dec-2026 (Day Order III)" },
      { date: '2026-12-05', dayOrder: 'IV', note: "W6 - 05-Dec-2026 (Day Order IV)" },
    ];

    let totalSessionsMarked = 0;

    for (const d of datesToMark) {
      console.log(`\nMarking timetable attendance for: ${d.date} (${d.note}) - Day Order ${d.dayOrder}`);
      
      // Mark for Section E
      for (let p = 1; p <= 5; p++) {
        const key = `${sectionEId}_${d.dayOrder}_${p}`;
        const entry = timetableMap[key];
        if (entry) {
          // Vary absentees slightly by period for realistic data
          const absents = p === 1 ? [2, 5, 14] : (p === 3 ? [2, 14] : [2, 5, 20]);
          const lates = p === 1 ? [8, 19, 25] : [8];
          await markPeriodAttendance(sectionEId, d.date, p, entry.teacher_id, studentsE, absents, lates);
          totalSessionsMarked++;
        }
      }
      // Also mark whole day summary session (period 0)
      const hodTeacher = await client.query(`SELECT id FROM teachers WHERE employee_number = 'SKCT-HOD-IT-001' LIMIT 1;`);
      const hodTeacherId = hodTeacher.rows[0].id;
      await markPeriodAttendance(sectionEId, d.date, 0, hodTeacherId, studentsE, [2, 5, 14], [8, 19]);
      totalSessionsMarked++;

      // Mark for Section G
      for (let p = 1; p <= 5; p++) {
        const key = `${sectionGId}_${d.dayOrder}_${p}`;
        const entry = timetableMap[key];
        if (entry) {
          const absents = p === 2 ? [4, 11] : (p === 4 ? [4, 11, 23] : [4]);
          const lates = p === 1 ? [15, 28] : [15];
          await markPeriodAttendance(sectionGId, d.date, p, entry.teacher_id, studentsG, absents, lates);
          totalSessionsMarked++;
        }
      }
      // Also mark whole day summary session (period 0)
      await markPeriodAttendance(sectionGId, d.date, 0, hodTeacherId, studentsG, [4, 11], [15]);
      totalSessionsMarked++;
    }

    console.log(`\nSuccessfully marked ${totalSessionsMarked} attendance sessions across Section E and Section G!`);

    await client.query('COMMIT');
    console.log('--- Successfully completed Section G Roster and Day Order Attendance Seed ---');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed Error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
