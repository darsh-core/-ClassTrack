/**
 * Seed Exam Halls, Seats, and Exam Registrations for SKCT Autonomous Examinations
 */

const { Pool } = require('pg');
require('dotenv').config();

const DATABASES = ['skct_database', 'school_erp_template'];

const HALLS = [
  {
    hall_id: 'LH-101',
    hall_name: 'Lecture Hall 101',
    capacity: 30,
    rows_count: 5,
    seats_per_row: 6,
    block: 'Main Academic Block',
    floor: 'First Floor'
  },
  {
    hall_id: 'LH-102',
    hall_name: 'Lecture Hall 102',
    capacity: 30,
    rows_count: 5,
    seats_per_row: 6,
    block: 'Main Academic Block',
    floor: 'First Floor'
  },
  {
    hall_id: 'LH-201',
    hall_name: 'Lecture Hall 201',
    capacity: 30,
    rows_count: 5,
    seats_per_row: 6,
    block: 'Main Academic Block',
    floor: 'Second Floor'
  },
  {
    hall_id: 'LH-202',
    hall_name: 'Lecture Hall 202',
    capacity: 30,
    rows_count: 5,
    seats_per_row: 6,
    block: 'Main Academic Block',
    floor: 'Second Floor'
  },
  {
    hall_id: 'IT-LAB-1',
    hall_name: 'Advanced Computing Lab',
    capacity: 36,
    rows_count: 6,
    seats_per_row: 6,
    block: 'IT Department Block',
    floor: 'Ground Floor'
  }
];

// Sample multi-department students to showcase round-robin interleaving
const ADDITIONAL_DEPTS = [
  {
    code: 'CSE',
    name: 'Computer Science and Engineering',
    students: [
      { reg: '727824TUCS001', name: 'Aakash V', gender: 'MALE' },
      { reg: '727824TUCS002', name: 'Ananya S', gender: 'FEMALE' },
      { reg: '727824TUCS003', name: 'Bala Chandran K', gender: 'MALE' },
      { reg: '727824TUCS004', name: 'Deepika R', gender: 'FEMALE' },
      { reg: '727824TUCS005', name: 'Dharun Kumar M', gender: 'MALE' },
      { reg: '727824TUCS006', name: 'Gokulnath P', gender: 'MALE' },
      { reg: '727824TUCS007', name: 'Harini B', gender: 'FEMALE' },
      { reg: '727824TUCS008', name: 'Karthik Raja S', gender: 'MALE' },
      { reg: '727824TUCS009', name: 'Lavanya M', gender: 'FEMALE' },
      { reg: '727824TUCS010', name: 'Manojkumar T', gender: 'MALE' },
      { reg: '727824TUCS011', name: 'Naveen Prasath R', gender: 'MALE' },
      { reg: '727824TUCS012', name: 'Pavithra K', gender: 'FEMALE' },
      { reg: '727824TUCS013', name: 'Rohit Sharma V', gender: 'MALE' },
      { reg: '727824TUCS014', name: 'Sanjay Kumar M', gender: 'MALE' },
      { reg: '727824TUCS015', name: 'Swetha P', gender: 'FEMALE' },
    ]
  },
  {
    code: 'ECE',
    name: 'Electronics and Communication Engineering',
    students: [
      { reg: '727824TUEC001', name: 'Adithya Ram C', gender: 'MALE' },
      { reg: '727824TUEC002', name: 'Bhavani Shankar S', gender: 'MALE' },
      { reg: '727824TUEC003', name: 'Divya Bharathi K', gender: 'FEMALE' },
      { reg: '727824TUEC004', name: 'Gowtham K', gender: 'MALE' },
      { reg: '727824TUEC005', name: 'Keerthana M', gender: 'FEMALE' },
      { reg: '727824TUEC006', name: 'Mohanraj P', gender: 'MALE' },
      { reg: '727824TUEC007', name: 'Nivetha R', gender: 'FEMALE' },
      { reg: '727824TUEC008', name: 'Praveen Kumar S', gender: 'MALE' },
      { reg: '727824TUEC009', name: 'Sneha Varshini B', gender: 'FEMALE' },
      { reg: '727824TUEC010', name: 'Vigneshwaran K', gender: 'MALE' },
    ]
  },
  {
    code: 'AIDS',
    name: 'Artificial Intelligence & Data Science',
    students: [
      { reg: '727824TUAD001', name: 'Ashwin Prabu R', gender: 'MALE' },
      { reg: '727824TUAD002', name: 'Charulatha N', gender: 'FEMALE' },
      { reg: '727824TUAD003', name: 'Dhanushika M', gender: 'FEMALE' },
      { reg: '727824TUAD004', name: 'Hariharan B', gender: 'MALE' },
      { reg: '727824TUAD005', name: 'Kaviyarasu T', gender: 'MALE' },
      { reg: '727824TUAD006', name: 'Madhumitha S', gender: 'FEMALE' },
      { reg: '727824TUAD007', name: 'Nitheesh Kumar P', gender: 'MALE' },
      { reg: '727824TUAD008', name: 'Rithanya S', gender: 'FEMALE' },
      { reg: '727824TUAD009', name: 'Surya Narayanan V', gender: 'MALE' },
      { reg: '727824TUAD010', name: 'Varun K', gender: 'MALE' },
    ]
  }
];

async function seedDatabase(dbName) {
  console.log(`\n========================================`);
  console.log(`Seeding Exam Halls & Registrations: ${dbName}`);
  console.log(`========================================`);

  const pool = new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: dbName,
  });

  try {
    // 1. Seed Exam Halls and Seats
    console.log('1. Seeding Exam Halls and Seats...');
    for (const h of HALLS) {
      const hallRes = await pool.query(`
        INSERT INTO exam_halls (hall_id, hall_name, capacity, rows_count, seats_per_row, block, floor, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE')
        ON CONFLICT (hall_id) DO UPDATE
        SET hall_name = EXCLUDED.hall_name,
            capacity = EXCLUDED.capacity,
            rows_count = EXCLUDED.rows_count,
            seats_per_row = EXCLUDED.seats_per_row,
            block = EXCLUDED.block,
            floor = EXCLUDED.floor
        RETURNING id;
      `, [h.hall_id, h.hall_name, h.capacity, h.rows_count, h.seats_per_row, h.block, h.floor]);

      const hallDbId = hallRes.rows[0].id;

      // Seed all individual seats for this hall
      for (let r = 1; r <= h.rows_count; r++) {
        for (let s = 1; s <= h.seats_per_row; s++) {
          const seatCode = `${h.hall_id}-R${r}-S${String(s).padStart(2, '0')}`;
          await pool.query(`
            INSERT INTO exam_seats (seat_id, hall_id, row_no, seat_no, seat_code, status)
            VALUES ($1, $2, $3, $4, $5, 'AVAILABLE')
            ON CONFLICT (hall_id, row_no, seat_no) DO UPDATE
            SET seat_id = EXCLUDED.seat_id,
                seat_code = EXCLUDED.seat_code;
          `, [seatCode, hallDbId, r, s, seatCode]);
        }
      }
      console.log(`  ✓ Hall ${h.hall_id} (${h.hall_name}): ${h.capacity} seats configured.`);
    }

    // 2. Ensure IT Department ID on existing students
    const itDeptRes = await pool.query(`SELECT id FROM departments WHERE department_code = 'IT' LIMIT 1`);
    if (itDeptRes.rows.length > 0) {
      const itDeptId = itDeptRes.rows[0].id;
      await pool.query(`
        UPDATE students
        SET department_id = $1,
            register_no = admission_number,
            student_id = id::text
        WHERE department_id IS NULL;
      `, [itDeptId]);
    }

    // 3. Seed additional students for CSE, ECE, AIDS for round-robin diversity
    console.log('2. Seeding multi-department cohorts (CSE, ECE, AIDS)...');
    for (const d of ADDITIONAL_DEPTS) {
      const deptRes = await pool.query(`
        INSERT INTO departments (department_id, department_code, department_name)
        VALUES ($1, $2, $3)
        ON CONFLICT (department_code) DO UPDATE
        SET department_name = EXCLUDED.department_name
        RETURNING id;
      `, [`DEPT-${d.code}`, d.code, d.name]);
      const deptId = deptRes.rows[0].id;

      for (const st of d.students) {
        const existing = await pool.query(`SELECT id FROM students WHERE admission_number = $1`, [st.reg]);
        if (existing.rows.length === 0) {
          await pool.query(`
            INSERT INTO students (
              admission_number, register_no, student_id, full_name, gender, status,
              admission_date, department_id
            ) VALUES ($1, $1, gen_random_uuid()::text, $2, $3, 'ACTIVE', CURRENT_DATE, $4);
          `, [st.reg, st.name, st.gender, deptId]);
        } else {
          await pool.query(`
            UPDATE students 
            SET department_id = $1, register_no = admission_number, student_id = id::text
            WHERE id = $2;
          `, [deptId, existing.rows[0].id]);
        }
      }
      console.log(`  ✓ Department ${d.code} (${d.name}): ${d.students.length} students synchronized.`);
    }

    // 4. Register All Active Students for the Active Exams & Subjects
    console.log('3. Registering students for exam subjects in exam_registrations...');
    const examRes = await pool.query(`SELECT id FROM exams WHERE status IN ('COMPLETED', 'PLANNED', 'ONGOING') ORDER BY start_date DESC LIMIT 1`);
    if (examRes.rows.length > 0) {
      const examId = examRes.rows[0].id;
      const subjectsRes = await pool.query(`SELECT id FROM subjects LIMIT 5`);
      const allStudentsRes = await pool.query(`SELECT id FROM students WHERE status = 'ACTIVE'`);

      let regCount = 0;
      for (const st of allStudentsRes.rows) {
        for (const sub of subjectsRes.rows) {
          await pool.query(`
            INSERT INTO exam_registrations (student_id, exam_id, subject_id, status)
            VALUES ($1, $2, $3, 'APPROVED')
            ON CONFLICT (student_id, exam_id, subject_id) DO NOTHING;
          `, [st.id, examId, sub.id]);
          regCount++;
        }
      }
      console.log(`  ✓ Exam registrations: registered ${allStudentsRes.rows.length} students across subjects.`);
    }

    console.log(`✅ Seeding completed for ${dbName}`);
  } catch (err) {
    console.error(`❌ Seeding failed for ${dbName}:`, err);
    throw err;
  } finally {
    await pool.end();
  }
}

async function run() {
  for (const db of DATABASES) {
    try {
      await seedDatabase(db);
    } catch (e) {
      console.error(e);
    }
  }
}

run();
