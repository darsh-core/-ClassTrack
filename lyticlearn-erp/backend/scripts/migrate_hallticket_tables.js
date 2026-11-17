/**
 * Database Migration: Exam Hall Tickets & Round-Robin Seating Tables
 * Sets up departments, exam_halls, exam_seats, exam_registrations, and seating_allocations
 */

const { Pool } = require('pg');
require('dotenv').config();

const DATABASES = ['skct_database', 'school_erp_template'];

async function migrateDatabase(dbName) {
  console.log(`\n========================================`);
  console.log(`Migrating database: ${dbName}`);
  console.log(`========================================`);

  const pool = new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: dbName,
  });

  try {
    await pool.query('BEGIN');

    // 1. Departments Table
    console.log('1. Creating departments table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS departments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        department_id VARCHAR(50) UNIQUE,
        department_code VARCHAR(20) UNIQUE NOT NULL,
        department_name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Insert Default Departments if empty
    await pool.query(`
      INSERT INTO departments (department_id, department_code, department_name)
      VALUES 
        ('DEPT-IT', 'IT', 'Information Technology'),
        ('DEPT-CSE', 'CSE', 'Computer Science and Engineering'),
        ('DEPT-ECE', 'ECE', 'Electronics and Communication Engineering'),
        ('DEPT-AIDS', 'AIDS', 'Artificial Intelligence & Data Science'),
        ('DEPT-MECH', 'MECH', 'Mechanical Engineering')
      ON CONFLICT (department_code) DO UPDATE
      SET department_name = EXCLUDED.department_name;
    `);

    // 2. Add columns to students table
    console.log('2. Updating students table columns (student_id, register_no, department_id)...');
    await pool.query(`
      ALTER TABLE students ADD COLUMN IF NOT EXISTS student_id VARCHAR(50);
      ALTER TABLE students ADD COLUMN IF NOT EXISTS register_no VARCHAR(50);
      ALTER TABLE students ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES departments(id);
    `);

    // Backfill register_no and student_id
    await pool.query(`
      UPDATE students 
      SET register_no = admission_number 
      WHERE register_no IS NULL AND admission_number IS NOT NULL;

      UPDATE students 
      SET student_id = id::text 
      WHERE student_id IS NULL;
    `);

    // Link IT department to students with TUIT or in IT classes
    const itDeptRes = await pool.query(`SELECT id FROM departments WHERE department_code = 'IT' LIMIT 1`);
    if (itDeptRes.rows.length > 0) {
      const itDeptId = itDeptRes.rows[0].id;
      await pool.query(`
        UPDATE students
        SET department_id = $1
        WHERE department_id IS NULL AND (admission_number ILIKE '%IT%' OR admission_number ILIKE '%TUIT%');
      `, [itDeptId]);
    }

    // 3. Add columns to exams table
    console.log('3. Updating exams table columns (exam_id, semester, exam_date)...');
    await pool.query(`
      ALTER TABLE exams ADD COLUMN IF NOT EXISTS exam_id VARCHAR(50);
      ALTER TABLE exams ADD COLUMN IF NOT EXISTS semester INT DEFAULT 5;
      ALTER TABLE exams ADD COLUMN IF NOT EXISTS exam_date DATE;
    `);
    await pool.query(`
      UPDATE exams 
      SET exam_id = id::text 
      WHERE exam_id IS NULL;

      UPDATE exams 
      SET exam_date = COALESCE(start_date, CURRENT_DATE) 
      WHERE exam_date IS NULL;
    `);

    // 4. Add columns to exam_subjects
    console.log('4. Updating exam_subjects table (session, exam_date)...');
    await pool.query(`
      ALTER TABLE exam_subjects ADD COLUMN IF NOT EXISTS session VARCHAR(10) DEFAULT 'FN';
    `);

    // 5. Exam Registrations Table
    console.log('5. Creating exam_registrations table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exam_registrations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
        subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'REGISTERED',
        registration_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(student_id, exam_id, subject_id)
      );
    `);

    // 6. Exam Halls Table
    console.log('6. Creating exam_halls table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exam_halls (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        hall_id VARCHAR(50) UNIQUE NOT NULL,
        hall_name VARCHAR(100) NOT NULL,
        capacity INT NOT NULL DEFAULT 30,
        rows_count INT NOT NULL DEFAULT 5,
        seats_per_row INT NOT NULL DEFAULT 6,
        block VARCHAR(100) DEFAULT 'Main Academic Block',
        floor VARCHAR(50) DEFAULT 'First Floor',
        status VARCHAR(20) DEFAULT 'ACTIVE',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 7. Exam Seats Table
    console.log('7. Creating exam_seats table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS exam_seats (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        seat_id VARCHAR(50) UNIQUE NOT NULL,
        hall_id UUID NOT NULL REFERENCES exam_halls(id) ON DELETE CASCADE,
        row_no INT NOT NULL,
        seat_no INT NOT NULL,
        seat_code VARCHAR(50) NOT NULL,
        status VARCHAR(20) DEFAULT 'AVAILABLE',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(hall_id, row_no, seat_no)
      );
    `);

    // 8. Seating Allocations Table
    console.log('8. Creating seating_allocations table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS seating_allocations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
        subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
        hall_id UUID NOT NULL REFERENCES exam_halls(id) ON DELETE CASCADE,
        seat_id UUID NOT NULL REFERENCES exam_seats(id) ON DELETE CASCADE,
        allocation_status VARCHAR(20) DEFAULT 'ALLOCATED',
        allocated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(student_id, exam_id, subject_id),
        UNIQUE(exam_id, subject_id, seat_id)
      );
    `);

    // Indexes for fast querying
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_exam_reg_student ON exam_registrations(student_id);
      CREATE INDEX IF NOT EXISTS idx_exam_reg_exam ON exam_registrations(exam_id);
      CREATE INDEX IF NOT EXISTS idx_seat_alloc_exam_sub ON seating_allocations(exam_id, subject_id);
      CREATE INDEX IF NOT EXISTS idx_seat_alloc_student ON seating_allocations(student_id);
      CREATE INDEX IF NOT EXISTS idx_seat_alloc_hall ON seating_allocations(hall_id);
      CREATE INDEX IF NOT EXISTS idx_exam_seats_hall ON exam_seats(hall_id);
    `);

    await pool.query('COMMIT');
    console.log(`✅ Migration completed successfully for ${dbName}`);
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error(`❌ Migration failed for ${dbName}:`, err);
    throw err;
  } finally {
    await pool.end();
  }
}

async function run() {
  for (const db of DATABASES) {
    try {
      await migrateDatabase(db);
    } catch (e) {
      console.error(`Error on ${db}:`, e.message);
    }
  }
}

run();
