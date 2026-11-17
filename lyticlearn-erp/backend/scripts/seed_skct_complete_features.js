/**
 * Complete SKCT Features Database Setup & Seeder
 * Populates skct_database with:
 * - Enhanced leave_requests schema for student OD & Leaves
 * - Exams, Exam Subjects, and Student Marks for all 63 students (with realistic grades & GPA)
 * - Upcoming Exam Schedule (Apr 2027 Autonomous Practical & Theory)
 * - Pending Fee Invoices for Online Payment (Exam fee, Skill Certification fee)
 * - Classroom Materials, Lecture Notes, Lab Manuals, and Assignments
 * - Initial Sample Leave & OD requests
 */

const { Pool } = require('pg');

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
    console.log('--- Starting Complete SKCT Features Setup ---');

    // 1. Ensure students table has user_id
    await client.query(`
      ALTER TABLE students ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
      UPDATE students s SET user_id = u.id FROM users u WHERE LOWER(u.email) LIKE LOWER(s.admission_number) || '@skct.edu.in';
    `);

    // 2. Enhance leave_requests table for Student Leave & OD
    console.log('1. Enhancing leave_requests schema for student leaves & On Duty (OD)...');
    await client.query(`
      ALTER TABLE leave_requests ALTER COLUMN requested_by DROP NOT NULL;
      ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS applicant_user_id UUID REFERENCES users(id) ON DELETE SET NULL;
      ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS leave_type VARCHAR(50) DEFAULT 'CASUAL_LEAVE';
      ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS event_name VARCHAR(150);
      ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS proof_url TEXT;
      ALTER TABLE leave_requests ADD COLUMN IF NOT EXISTS reviewer_remarks TEXT;
    `);

    // 3. Create Classroom tables if they do not exist
    console.log('2. Setting up Digital Classroom tables...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS classroom_posts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
        section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
        posted_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        post_type VARCHAR(30) NOT NULL DEFAULT 'ANNOUNCEMENT', -- ANNOUNCEMENT, MATERIAL, ASSIGNMENT
        title VARCHAR(250) NOT NULL,
        content TEXT,
        attachment_url TEXT,
        attachment_name VARCHAR(255),
        due_date TIMESTAMP WITH TIME ZONE,
        max_points NUMERIC(5,2),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS classroom_submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        post_id UUID NOT NULL REFERENCES classroom_posts(id) ON DELETE CASCADE,
        student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        submission_text TEXT,
        attachment_url TEXT,
        attachment_name VARCHAR(255),
        status VARCHAR(20) NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, GRADED, RETURNED
        grade NUMERIC(5,2),
        feedback TEXT,
        submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE (post_id, student_id)
      );
    `);

    // Fetch Section E, Academic Year, Teachers, and Students
    const secRes = await client.query(`
      SELECT sec.id, sec.class_id, c.class_name, sec.section_name, ay.id AS academic_year_id
      FROM sections sec
      JOIN classes c ON sec.class_id = c.id
      JOIN academic_years ay ON c.academic_year_id = ay.id
      WHERE sec.section_name = 'Section E' AND c.class_name = 'III Year IT'
      LIMIT 1;
    `);
    const sectionE = secRes.rows[0];
    const sectionEId = sectionE.id;
    const academicYearId = sectionE.academic_year_id;

    const studentsRes = await client.query(`
      SELECT id, admission_number, full_name, user_id FROM students ORDER BY admission_number ASC;
    `);
    const allStudents = studentsRes.rows;
    console.log(`Found ${allStudents.length} students in Section E.`);

    const subjectsRes = await client.query(`
      SELECT s.id, s.subject_code, s.subject_name, ta.teacher_id, t.user_id AS teacher_user_id
      FROM subjects s
      LEFT JOIN teacher_assignments ta ON s.id = ta.subject_id AND ta.section_id = $1
      LEFT JOIN teachers t ON ta.teacher_id = t.id
      ORDER BY s.subject_code;
    `, [sectionEId]);
    const subjects = subjectsRes.rows;

    const hodRes = await client.query(`SELECT id, user_id FROM teachers WHERE employee_number = 'SKCT-HOD-IT-001' LIMIT 1;`);
    const hodTeacherId = hodRes.rows[0]?.id;
    const hodUserId = hodRes.rows[0]?.user_id;

    // 4. Seed Exams, Exam Subjects, and Student Marks
    console.log('3. Seeding Autonomous Examinations and Marks...');
    // A. Completed Exam: End Semester Examination (Fall 2026)
    const exam1Res = await client.query(`
      INSERT INTO exams (academic_year_id, exam_name, start_date, end_date, status)
      VALUES ($1, 'Autonomous End Semester Examinations (Fall 2026)', '2026-10-15', '2026-10-28', 'COMPLETED')
      ON CONFLICT DO NOTHING
      RETURNING id;
    `, [academicYearId]);

    let exam1Id = exam1Res.rows[0]?.id;
    if (!exam1Id) {
      const ex1 = await client.query(`SELECT id FROM exams WHERE exam_name LIKE '%Fall 2026%' LIMIT 1`);
      exam1Id = ex1.rows[0].id;
    }

    // B. Planned Exam: Autonomous End Semester Examinations (Even Semester 2027)
    await client.query(`
      INSERT INTO exams (academic_year_id, exam_name, start_date, end_date, status)
      VALUES ($1, 'Autonomous End Semester Practical & Theory Examinations (Even Sem 2027)', '2027-04-01', '2027-04-20', 'PLANNED')
      ON CONFLICT DO NOTHING;
    `, [academicYearId]);

    // Insert Exam Subjects for Exam 1 (Fall 2026)
    const coreCourseCodes = ['23IT502', '23ITC03', '23CS502', '23CS504', '23IT505'];
    const examSubjectsMap = {};

    for (let i = 0; i < coreCourseCodes.length; i++) {
      const code = coreCourseCodes[i];
      const sub = subjects.find(s => s.subject_code === code) || subjects[0];
      const examDate = `2026-10-${15 + (i * 2)}`;

      const esRes = await client.query(`
        INSERT INTO exam_subjects (exam_id, section_id, subject_id, max_marks, pass_marks, exam_date)
        VALUES ($1, $2, $3, 100.00, 50.00, $4)
        ON CONFLICT (exam_id, section_id, subject_id) DO UPDATE SET max_marks = 100.00, pass_marks = 50.00
        RETURNING id;
      `, [exam1Id, sectionEId, sub.id, examDate]);
      examSubjectsMap[code] = esRes.rows[0].id;
    }

    // Insert Student Marks for all 63 students
    console.log('Recording marks and autonomous grades for 63 students...');
    for (let sIdx = 0; sIdx < allStudents.length; sIdx++) {
      const st = allStudents[sIdx];
      // Generate realistic student grade distribution based on student index
      // High performers: ~85-98, Average: ~72-88, Good pass: ~65-78
      const seedBase = 74 + ((sIdx * 19) % 21);

      for (let cIdx = 0; cIdx < coreCourseCodes.length; cIdx++) {
        const code = coreCourseCodes[cIdx];
        const esId = examSubjectsMap[code];
        const variance = ((sIdx * 3 + cIdx * 7) % 11) - 4;
        const marks = Math.min(99, Math.max(58, seedBase + variance));

        let grade = 'A';
        if (marks >= 90) grade = 'O';
        else if (marks >= 80) grade = 'A+';
        else if (marks >= 70) grade = 'A';
        else if (marks >= 60) grade = 'B+';
        else grade = 'B';

        await client.query(`
          INSERT INTO student_marks (exam_subject_id, student_id, marks_obtained, remarks, updated_by)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (exam_subject_id, student_id)
          DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained, remarks = EXCLUDED.remarks, updated_at = NOW();
        `, [esId, st.id, marks, `Grade: ${grade} | Credit: 3.0 | Status: PASS`, hodTeacherId]);
      }
    }
    console.log('Successfully recorded 315 course marks for 63 students.');

    // 5. Seed Active Unpaid Fee Invoices for Online Payment
    console.log('4. Seeding active pending fee invoices for online payment...');
    for (let sIdx = 0; sIdx < allStudents.length; sIdx++) {
      const st = allStudents[sIdx];
      const invNum = `INV-SKCT-EXAM-${st.admission_number}`;

      // Check if invoice exists
      const existingInv = await client.query(`
        SELECT id FROM student_invoices WHERE invoice_number = $1;
      `, [invNum]);

      if (existingInv.rows.length === 0) {
        const invRes = await client.query(`
          INSERT INTO student_invoices (student_id, invoice_number, issue_date, due_date, total_amount, status)
          VALUES ($1, $2, '2026-11-01', '2026-12-10', 2850.00, 'UNPAID')
          RETURNING id;
        `, [st.id, invNum]);
        const invId = invRes.rows[0].id;

        await client.query(`
          INSERT INTO invoice_items (invoice_id, description, amount)
          VALUES 
            ($1, 'Autonomous End-Semester Examination Fee (Nov 2026)', 1850.00),
            ($1, 'Special Autonomous Lab & Project Evaluation Fee', 1000.00);
        `, [invId]);
      }
    }
    console.log('Created pending examination invoices for online fee payment.');

    // 6. Seed Sample Leave & OD Applications
    console.log('5. Seeding initial Leave and OD (On Duty) records...');
    const sampleLeaves = [
      {
        regNo: '727824TUIT001',
        type: 'ON_DUTY',
        eventName: 'KRISHNECS 2026 National Hackathon - PSG Tech',
        reason: 'Selected as finalist in Smart India Hackathon internal round. Representing SKCT Information Technology department.',
        startDate: '2026-11-18',
        endDate: '2026-11-19',
        status: 'APPROVED',
        proof: 'https://krishnecs.skct.edu.in/invitation.pdf',
        remarks: 'Approved by HOD. OD granted under departmental technical activity quota.',
      },
      {
        regNo: '727824TUIT001',
        type: 'LEAVE',
        eventName: 'Viral Fever / Medical Leave',
        reason: 'Diagnosed with viral fever. Advised 2 days medical rest by physician.',
        startDate: '2026-10-12',
        endDate: '2026-10-13',
        status: 'APPROVED',
        proof: 'Medical Certificate from SKCT Health Centre',
        remarks: 'Medical leave approved with attendance exemption.',
      },
      {
        regNo: '727824TUIT002',
        type: 'ON_DUTY',
        eventName: 'Anna University Inter-Collegiate Basketball Tournament',
        reason: 'Playing point guard for college basketball team at Zone 9 competitions.',
        startDate: '2026-11-24',
        endDate: '2026-11-25',
        status: 'SUBMITTED',
        proof: 'Director of Physical Education Recommendation Letter',
        remarks: 'Under review by Faculty Advisor.',
      },
      {
        regNo: '727824TUIT003',
        type: 'ON_DUTY',
        eventName: 'Google Developer Group DevFest 2026 Coimbatore',
        reason: 'Invited student speaker on WebAssembly and Modern React Performance.',
        startDate: '2026-12-05',
        endDate: '2026-12-05',
        status: 'SUBMITTED',
        proof: 'https://gdgcoimbatore.dev/speaker-pass',
        remarks: 'Awaiting HOD approval.',
      },
      {
        regNo: '727824TUIT029', // Darshini B
        type: 'ON_DUTY',
        eventName: 'AICTE Smart India Hackathon Grand Finale',
        reason: 'Team Lead for AI-driven Healthcare ERP project representing SKCT at Mumbai nodal centre.',
        startDate: '2026-11-20',
        endDate: '2026-11-22',
        status: 'APPROVED',
        proof: 'AICTE SIH 2026 Official Finalist Letter',
        remarks: 'Approved by HOD and Principal. Travel allowance and OD granted.',
      },
    ];

    for (const l of sampleLeaves) {
      const student = allStudents.find(s => s.admission_number === l.regNo);
      if (student) {
        await client.query(`
          INSERT INTO leave_requests (
            student_id, applicant_user_id, leave_type, event_name,
            reason, start_date, end_date, status, proof_url, reviewer_remarks, reviewed_by, reviewed_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT DO NOTHING;
        `, [
          student.id,
          student.user_id,
          l.type,
          l.eventName,
          l.reason,
          l.startDate,
          l.endDate,
          l.status,
          l.proof,
          l.remarks,
          l.status === 'APPROVED' ? hodUserId : null,
          l.status === 'APPROVED' ? new Date() : null,
        ]);
      }
    }
    console.log('Seeded sample Leave and OD records.');

    // 7. Seed Digital Classroom Course Materials & Assignments
    console.log('6. Seeding Digital Classroom Stream, Study Materials & Assignments...');
    const classroomData = [
      {
        subjectCode: 'IT301',
        posts: [
          {
            type: 'MATERIAL',
            title: 'Unit 1 & 2 Lecture Notes: React 19 State Architecture & Vite Pipelines',
            content: 'Comprehensive slide deck and code repository covering Component Lifecycles, Custom Hooks, Redux Toolkit Query, and Fast HMR bundlers.',
            attachmentUrl: 'https://skct.edu.in/courseware/IT301_Unit1_React19.pdf',
            attachmentName: 'IT301_Unit1_React19.pdf',
          },
          {
            type: 'ASSIGNMENT',
            title: 'Lab Mini Project: Multi-Tenant Role Based Access Dashboard',
            content: 'Design and implement a responsive dashboard with JWT authentication, tenant isolation middleware, and real-time attendance graphs. Submit GitHub repository link.',
            attachmentUrl: 'https://skct.edu.in/assignments/IT301_Lab_Assignment_3.pdf',
            attachmentName: 'IT301_Lab_Assignment_3.pdf',
            dueDate: '2026-11-30 23:59:00+05:30',
            maxPoints: 50,
          },
          {
            type: 'ANNOUNCEMENT',
            title: 'Hands-on Workshop: Building Scalable Microservices with Node.js',
            content: 'Special guest lecture by alumni tech lead from Zoho Corp this Friday during period 3 & 4 in Computing Lab 3.',
          },
        ],
      },
      {
        subjectCode: '23IT502',
        posts: [
          {
            type: 'MATERIAL',
            title: 'Applied Cryptography: RSA, Diffie-Hellman & Elliptic Curve Reference Sheet',
            content: 'Mathematical formulations, modular arithmetic proofs, and OpenSSL CLI cheatsheet for laboratory exercise 4.',
            attachmentUrl: 'https://skct.edu.in/courseware/23IT502_Cryptography_Lab_Manual.pdf',
            attachmentName: '23IT502_Lab_Manual.pdf',
          },
          {
            type: 'ASSIGNMENT',
            title: 'Assignment 2: AES-256 GCM Encryption and Digital Signatures Implementation',
            content: 'Implement hybrid encryption for file payloads with SHA-256 digital signature verification in Python or Node.js.',
            dueDate: '2026-12-04 23:59:00+05:30',
            maxPoints: 25,
          },
        ],
      },
      {
        subjectCode: '23ITC03',
        posts: [
          {
            type: 'MATERIAL',
            title: 'Distributed Computing Systems: Raft & Paxos Consensus Algorithms',
            content: 'Lecture notes on distributed leader election, log replication, safety guarantees, and Byzantine fault tolerance.',
            attachmentUrl: 'https://skct.edu.in/courseware/23ITC03_Distributed_Consensus.pdf',
            attachmentName: '23ITC03_Consensus_Notes.pdf',
          },
          {
            type: 'ASSIGNMENT',
            title: 'MapReduce Paradigm & Apache Spark Pipeline Exercise',
            content: 'Process 1GB server log files using PySpark and compute top IP request distributions and error codes.',
            dueDate: '2026-12-08 23:59:00+05:30',
            maxPoints: 30,
          },
        ],
      },
      {
        subjectCode: '23CS502',
        posts: [
          {
            type: 'MATERIAL',
            title: 'Software Testing & Quality Assurance: Selenium & Cypress End-to-End Suite',
            content: 'Lab instruction sheet for automated regression testing of college portal web forms and authentication flows.',
            attachmentUrl: 'https://skct.edu.in/courseware/23CS502_Testing_Automation.pdf',
            attachmentName: '23CS502_Automation_Suite.pdf',
          },
        ],
      },
      {
        subjectCode: '23CS504',
        posts: [
          {
            type: 'MATERIAL',
            title: 'Cloud Infrastructure & Services: Terraform & Kubernetes Cluster Setup',
            content: 'Step-by-step documentation for deploying multi-tier applications on Google Kubernetes Engine (GKE) with Cloud SQL.',
            attachmentUrl: 'https://skct.edu.in/courseware/23CS504_Kubernetes_GKE_Guide.pdf',
            attachmentName: '23CS504_GKE_Guide.pdf',
          },
        ],
      },
    ];

    let postCount = 0;
    for (const item of classroomData) {
      const sub = subjects.find(s => s.subject_code === item.subjectCode);
      if (!sub) continue;
      const authorUserId = sub.teacher_user_id || hodUserId;

      for (const p of item.posts) {
        const postRes = await client.query(`
          INSERT INTO classroom_posts (
            subject_id, section_id, posted_by, post_type, title, content,
            attachment_url, attachment_name, due_date, max_points
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          RETURNING id;
        `, [
          sub.id,
          sectionEId,
          authorUserId,
          p.type,
          p.title,
          p.content,
          p.attachmentUrl || null,
          p.attachmentName || null,
          p.dueDate || null,
          p.maxPoints || null,
        ]);
        const postId = postRes.rows[0].id;
        postCount++;

        // If it's an assignment, add a sample submission for the first student
        if (p.type === 'ASSIGNMENT' && allStudents[0]) {
          await client.query(`
            INSERT INTO classroom_submissions (post_id, student_id, submission_text, attachment_url, status, grade, feedback)
            VALUES ($1, $2, 'Completed assignment and tested test cases locally. All unit tests passing 100%.', 'https://github.com/skct-it-2026/lab-assignment-solution', 'GRADED', $3, 'Excellent clean architecture and comprehensive error handling.')
            ON CONFLICT (post_id, student_id) DO NOTHING;
          `, [postId, allStudents[0].id, p.maxPoints ? p.maxPoints - 2 : 23]);
        }
      }
    }
    console.log(`Seeded ${postCount} digital classroom posts across courses.`);

    await client.query('COMMIT');
    console.log('--- Successfully completed Complete SKCT Features Setup! ---');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error setting up SKCT features:', err);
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
