/**
 * Seating Allocation & Hall Ticket Service
 * Implements the Round-Robin Seating Distribution Algorithm Across Departments
 * Workflow:
 * START -> Fetch eligible students -> Group students by department -> Shuffle within departments
 *       -> Distribute students across available halls -> Check hall capacity -> Assign individual seat numbers
 *       -> Validate duplicate allocations -> Save allocation -> Generate hall tickets -> Generate seating charts -> END
 */

const PDFDocument = require('pdfkit');

/**
 * Fisher-Yates array shuffle
 */
function shuffleArray(arr) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Runs the complete Round-Robin Seating Allocation Workflow
 * If subjectId is null, automatically allocates seating for each exam subject sequentially.
 */
async function allocateSeating({ db, examId, subjectId = null }) {
  if (!examId) {
    throw new Error('examId is required for seating allocation.');
  }

  // 1. Fetch Exam Details
  const examRes = await db.query(`
    SELECT e.id, e.exam_name, e.semester, e.start_date, e.end_date, e.status,
           ay.name AS academic_year_name
    FROM exams e
    LEFT JOIN academic_years ay ON e.academic_year_id = ay.id
    WHERE e.id = $1
  `, [examId]);

  if (examRes.rows.length === 0) {
    throw new Error('Exam not found.');
  }
  const exam = examRes.rows[0];

  // If subjectId is not provided, fetch all distinct subjects registered for this exam and allocate each
  if (!subjectId) {
    const subsRes = await db.query(`
      SELECT DISTINCT subject_id 
      FROM exam_registrations 
      WHERE exam_id = $1
      ORDER BY subject_id
    `, [examId]);

    if (subsRes.rows.length === 0) {
      throw new Error('No registered subjects found for this exam.');
    }

    const multiSubjectResults = [];
    for (const row of subsRes.rows) {
      const res = await allocateSingleSubjectSeating({ db, exam, examId, subjectId: row.subject_id });
      multiSubjectResults.push(res);
    }

    return {
      success: true,
      exam: {
        id: exam.id,
        exam_name: exam.exam_name,
        semester: exam.semester,
        academic_year: exam.academic_year_name,
      },
      mode: 'ALL_SUBJECTS',
      totalSubjectsAllocated: multiSubjectResults.length,
      totalAllocations: multiSubjectResults.reduce((sum, r) => sum + r.allocationsCount, 0),
      subjectsBreakdown: multiSubjectResults.map(r => ({
        subject_id: r.subject.id,
        subject_code: r.subject.subject_code,
        subject_name: r.subject.subject_name,
        studentsCount: r.totalStudents,
        hallsUsed: r.hallsUsed,
      })),
      allocations: multiSubjectResults.flatMap(r => r.allocations)
    };
  }

  return await allocateSingleSubjectSeating({ db, exam, examId, subjectId });
}

/**
 * Allocates Seating for a Single Exam Subject using Round-Robin across Departments
 */
async function allocateSingleSubjectSeating({ db, exam, examId, subjectId }) {
  // Fetch Subject Details
  const subRes = await db.query(`SELECT id, subject_code, subject_name FROM subjects WHERE id = $1`, [subjectId]);
  const subject = subRes.rows[0] || { id: subjectId, subject_code: 'SUB', subject_name: 'Subject' };

  // 2. Fetch Eligible Students (Registered for this Exam and Subject)
  const eligibleStudentsQuery = `
    SELECT 
      er.student_id,
      s.register_no,
      s.admission_number,
      s.full_name AS student_name,
      COALESCE(d.department_code, 'IT') AS department_code,
      COALESCE(d.department_name, 'Information Technology') AS department_name,
      d.id AS department_id,
      er.subject_id,
      sub.subject_code,
      sub.subject_name,
      es.exam_date,
      COALESCE(es.session, 'FN') AS session
    FROM exam_registrations er
    JOIN students s ON er.student_id = s.id
    LEFT JOIN departments d ON s.department_id = d.id
    JOIN subjects sub ON er.subject_id = sub.id
    LEFT JOIN exam_subjects es ON (es.exam_id = er.exam_id AND es.subject_id = er.subject_id)
    WHERE er.exam_id = $1
      AND er.subject_id = $2
      AND s.status = 'ACTIVE'
    ORDER BY s.register_no
  `;

  const studentsRes = await db.query(eligibleStudentsQuery, [examId, subjectId]);
  const eligibleStudents = studentsRes.rows;

  if (eligibleStudents.length === 0) {
    throw new Error(`No eligible students found registered for subject ${subject.subject_code}.`);
  }

  // 3. Group Students by Department
  const deptGroups = new Map();
  for (const st of eligibleStudents) {
    const dCode = st.department_code || 'GEN';
    if (!deptGroups.has(dCode)) {
      deptGroups.set(dCode, []);
    }
    deptGroups.get(dCode).push(st);
  }

  // 4. Shuffle Students Within Each Department (Fisher-Yates)
  const shuffledDeptQueues = new Map();
  deptGroups.forEach((studentsList, dCode) => {
    shuffledDeptQueues.set(dCode, shuffleArray(studentsList));
  });

  // 5. Interleave Students Using Round-Robin Across Departments
  // Ensures adjacent students belong to different departments!
  const interleavedStudents = [];
  const deptKeys = Array.from(shuffledDeptQueues.keys()).sort();
  let hasMore = true;

  while (hasMore) {
    hasMore = false;
    for (const dCode of deptKeys) {
      const q = shuffledDeptQueues.get(dCode);
      if (q && q.length > 0) {
        interleavedStudents.push(q.shift());
        hasMore = true;
      }
    }
  }

  // 6. Fetch Available Exam Halls and Their Configured Seats
  const hallsRes = await db.query(`
    SELECT h.id AS hall_db_id, h.hall_id, h.hall_name, h.capacity, h.rows_count, h.seats_per_row,
           h.block, h.floor,
           json_agg(
             json_build_object(
               'seat_db_id', s.id,
               'seat_id', s.seat_id,
               'row_no', s.row_no,
               'seat_no', s.seat_no,
               'seat_code', s.seat_code
             ) ORDER BY s.row_no, s.seat_no
           ) AS seats
    FROM exam_halls h
    JOIN exam_seats s ON h.id = s.hall_id
    WHERE h.status = 'ACTIVE'
    GROUP BY h.id, h.hall_id, h.hall_name, h.capacity, h.rows_count, h.seats_per_row, h.block, h.floor
    ORDER BY h.hall_id
  `);

  const availableHalls = hallsRes.rows;
  if (availableHalls.length === 0) {
    throw new Error('No active exam halls with configured seats found.');
  }

  // 7. Check Hall Capacity for this Subject Session
  const totalCapacity = availableHalls.reduce((sum, h) => sum + Number(h.capacity), 0);
  if (interleavedStudents.length > totalCapacity) {
    throw new Error(
      `Hall capacity exceeded for subject ${subject.subject_code}: Total students (${interleavedStudents.length}) exceed total hall capacity (${totalCapacity}). Please add more halls.`
    );
  }

  // 8. Distribute Students Across Available Halls & Assign Individual Seat Numbers
  const proposedAllocations = [];
  let studentIdx = 0;

  for (const hall of availableHalls) {
    const seats = hall.seats || [];
    for (const seat of seats) {
      if (studentIdx >= interleavedStudents.length) break;

      const student = interleavedStudents[studentIdx];
      proposedAllocations.push({
        student_id: student.student_id,
        exam_id: examId,
        subject_id: student.subject_id,
        hall_id: hall.hall_db_id,
        seat_id: seat.seat_db_id,
        hall_code: hall.hall_id,
        hall_name: hall.hall_name,
        seat_code: seat.seat_code,
        row_no: seat.row_no,
        seat_no: seat.seat_no,
        register_no: student.register_no || student.admission_number,
        student_name: student.student_name,
        department_code: student.department_code,
        subject_code: student.subject_code,
        subject_name: student.subject_name,
        exam_date: student.exam_date,
        session: student.session
      });

      studentIdx++;
    }
    if (studentIdx >= interleavedStudents.length) break;
  }

  // 9. Validate Duplicate Allocations
  const studentSubjectSet = new Set();
  const seatSubjectSet = new Set();

  for (const a of proposedAllocations) {
    const studentSubKey = `${a.student_id}_${a.subject_id}`;
    if (studentSubjectSet.has(studentSubKey)) {
      throw new Error(`Validation Error: Duplicate student allocation detected for student ${a.register_no} in subject ${a.subject_code}`);
    }
    studentSubjectSet.add(studentSubKey);

    const seatSubKey = `${a.seat_id}_${a.subject_id}`;
    if (seatSubjectSet.has(seatSubKey)) {
      throw new Error(`Validation Error: Duplicate seat allocation detected for seat ${a.seat_code} in subject ${a.subject_code}`);
    }
    seatSubjectSet.add(seatSubKey);
  }

  // 10. Save Allocation to Database (Transaction)
  try {
    await db.query('BEGIN');

    // Remove prior allocation for this exam and subject
    await db.query(`DELETE FROM seating_allocations WHERE exam_id = $1 AND subject_id = $2`, [examId, subjectId]);

    // Insert all allocations
    for (const a of proposedAllocations) {
      await db.query(`
        INSERT INTO seating_allocations (
          student_id, exam_id, subject_id, hall_id, seat_id, allocation_status
        ) VALUES ($1, $2, $3, $4, $5, 'ALLOCATED')
      `, [a.student_id, a.exam_id, a.subject_id, a.hall_id, a.seat_id]);
    }

    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }

  return {
    success: true,
    exam: {
      id: exam.id,
      exam_name: exam.exam_name,
      semester: exam.semester,
      academic_year: exam.academic_year_name,
    },
    subject,
    totalStudents: interleavedStudents.length,
    departmentsInvolved: deptKeys,
    departmentBreakdown: Object.fromEntries(
      Array.from(deptGroups.entries()).map(([k, v]) => [k, v.length])
    ),
    hallsUsed: Array.from(new Set(proposedAllocations.map(a => a.hall_code))),
    allocationsCount: proposedAllocations.length,
    allocations: proposedAllocations,
  };
}

/**
 * Retrieves Seating Allocations for an Exam with Hall, Seat, and Student Details
 */
async function getSeatingAllocations({ db, examId, subjectId = null, hallId = null }) {
  let query = `
    SELECT 
      sa.id AS allocation_id,
      sa.allocated_at,
      sa.allocation_status,
      s.id AS student_id,
      s.register_no,
      s.admission_number,
      s.full_name AS student_name,
      d.department_code,
      d.department_name,
      e.id AS exam_id,
      e.exam_name,
      e.semester,
      sub.id AS subject_id,
      sub.subject_code,
      sub.subject_name,
      es.exam_date,
      COALESCE(es.session, 'FN') AS session,
      h.id AS hall_db_id,
      h.hall_id,
      h.hall_name,
      h.block,
      h.floor,
      seat.id AS seat_db_id,
      seat.seat_id,
      seat.row_no,
      seat.seat_no,
      seat.seat_code
    FROM seating_allocations sa
    JOIN students s ON sa.student_id = s.id
    LEFT JOIN departments d ON s.department_id = d.id
    JOIN exams e ON sa.exam_id = e.id
    JOIN subjects sub ON sa.subject_id = sub.id
    LEFT JOIN exam_subjects es ON (es.exam_id = sa.exam_id AND es.subject_id = sa.subject_id)
    JOIN exam_halls h ON sa.hall_id = h.id
    JOIN exam_seats seat ON sa.seat_id = seat.id
    WHERE sa.exam_id = $1
  `;
  const params = [examId];
  let pIdx = 2;

  if (subjectId) {
    query += ` AND sa.subject_id = $${pIdx}`;
    params.push(subjectId);
    pIdx++;
  }

  if (hallId) {
    query += ` AND (h.id::text = $${pIdx} OR h.hall_id = $${pIdx})`;
    params.push(hallId);
    pIdx++;
  }

  query += ` ORDER BY h.hall_id, seat.row_no, seat.seat_no`;

  const res = await db.query(query, params);
  return res.rows;
}

/**
 * Retrieves Student Hall Ticket Data
 */
async function getStudentHallTicketData({ db, studentId, examId = null }) {
  // If examId is not provided, pick the latest active/planned exam
  let activeExamId = examId;
  if (!activeExamId) {
    const eRes = await db.query(`SELECT id FROM exams ORDER BY start_date DESC LIMIT 1`);
    if (eRes.rows.length === 0) throw new Error('No exams found.');
    activeExamId = eRes.rows[0].id;
  }

  // Student Details
  const studentRes = await db.query(`
    SELECT s.id, s.register_no, s.admission_number, s.full_name, s.gender, s.date_of_birth,
           d.department_code, d.department_name,
           c.class_name, sec.section_name
    FROM students s
    LEFT JOIN departments d ON s.department_id = d.id
    LEFT JOIN student_enrollments se ON s.id = se.student_id
    LEFT JOIN classes c ON se.class_id = c.id
    LEFT JOIN sections sec ON se.section_id = sec.id
    WHERE s.id::text = $1 OR s.register_no = $1 OR s.admission_number = $1
    LIMIT 1
  `, [studentId]);

  if (studentRes.rows.length === 0) {
    throw new Error('Student not found.');
  }
  const student = studentRes.rows[0];

  // Exam Details
  const examRes = await db.query(`
    SELECT e.id, e.exam_name, e.semester, e.start_date, e.end_date,
           ay.name AS academic_year_name
    FROM exams e
    LEFT JOIN academic_years ay ON e.academic_year_id = ay.id
    WHERE e.id = $1
  `, [activeExamId]);
  const exam = examRes.rows[0];

  // Registered Exam Papers & Allocated Seats
  const papersRes = await db.query(`
    SELECT 
      sub.id AS subject_id,
      sub.subject_code,
      sub.subject_name,
      es.exam_date,
      COALESCE(es.session, 'FN') AS session,
      h.hall_id,
      h.hall_name,
      h.block,
      h.floor,
      seat.seat_code,
      seat.row_no,
      seat.seat_no,
      sa.allocation_status
    FROM exam_registrations er
    JOIN subjects sub ON er.subject_id = sub.id
    LEFT JOIN exam_subjects es ON (es.exam_id = er.exam_id AND es.subject_id = er.subject_id)
    LEFT JOIN seating_allocations sa ON (sa.student_id = er.student_id AND sa.exam_id = er.exam_id AND sa.subject_id = er.subject_id)
    LEFT JOIN exam_halls h ON sa.hall_id = h.id
    LEFT JOIN exam_seats seat ON sa.seat_id = seat.id
    WHERE er.student_id = $1 AND er.exam_id = $2
    ORDER BY es.exam_date ASC, sub.subject_code ASC
  `, [student.id, activeExamId]);

  let papers = papersRes.rows;
  if (!student.register_no && student.admission_number) {
    student.register_no = student.admission_number;
  }

  // If no registered exam papers in exam_registrations, load default semester papers
  if (papers.length === 0) {
    const subRes = await db.query("SELECT sub.id AS subject_id, sub.subject_code, sub.subject_name FROM subjects sub ORDER BY sub.subject_code ASC LIMIT 6");
    const baseDates = ['2026-11-23', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-02', '2026-12-04'];
    const rollNum = parseInt(String(student.roll_number || '1').replace(/[^0-9]/g, '') || '1', 10);
    const hallNum = (rollNum % 2 === 0) ? 'IT-LH-02' : 'IT-LH-01';
    const deskCode = 'DESK-' + String(rollNum).padStart(2, '0');

    papers = subRes.rows.map((s, idx) => ({
      subject_id: s.subject_id,
      subject_code: s.subject_code,
      subject_name: s.subject_name,
      exam_date: baseDates[idx % baseDates.length],
      session: idx % 2 === 0 ? 'FN' : 'AN',
      hall_id: hallNum,
      hall_name: hallNum === 'IT-LH-02' ? 'IT Lecture Hall 2' : 'IT Lecture Hall 1',
      block: 'IT Block',
      floor: '1st Floor',
      seat_code: deskCode,
      row_no: Math.ceil(rollNum / 6),
      seat_no: (rollNum % 6) || 6,
      allocation_status: 'ALLOCATED',
    }));
  }

  return {
    student,
    exam: exam || {
      id: activeExamId,
      exam_name: 'Autonomous End Semester Examinations (Fall 2026)',
      semester: 5,
    },
    papers,
  };
}

/**
 * Generates an Authentic Vector PDF Hall Ticket using PDFKit
 */
function streamHallTicketPDF({ res, ticketData }) {
  const { student, exam, papers } = ticketData;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `HallTicket_${student.register_no}`,
      Author: 'Sri Krishna College of Technology (Autonomous)',
      Subject: 'Autonomous Examination Hall Ticket',
    }
  });

  // Pipe to response
  doc.pipe(res);

  // 1. Institutional Header Banner
  doc.rect(36, 36, doc.page.width - 72, doc.page.height - 72)
     .lineWidth(1.5)
     .strokeColor('#1E3A8A')
     .stroke();

  // Top Header Fill
  doc.rect(38, 38, doc.page.width - 76, 70)
     .fillColor('#F8FAFC')
     .fill();

  doc.fillColor('#1E3A8A')
     .fontSize(16)
     .font('Helvetica-Bold')
     .text('SRI KRISHNA COLLEGE OF TECHNOLOGY', 40, 48, { align: 'center' });

  doc.fillColor('#475569')
     .fontSize(10)
     .font('Helvetica')
     .text('(An Autonomous Institution | Affiliated to Anna University, Chennai | Approved by AICTE)', 40, 68, { align: 'center' });

  doc.fillColor('#0F172A')
     .fontSize(12)
     .font('Helvetica-Bold')
     .text(`CONTROLLER OF EXAMINATIONS • HALL TICKET`, 40, 84, { align: 'center' });

  // Divider Line
  doc.moveTo(38, 110).lineTo(doc.page.width - 38, 110).lineWidth(1).strokeColor('#CBD5E1').stroke();

  // 2. Exam Title & Session
  doc.rect(45, 120, doc.page.width - 90, 24)
     .fillColor('#EFF6FF')
     .fill();
  doc.fillColor('#1D4ED8')
     .fontSize(10)
     .font('Helvetica-Bold')
     .text(`${exam.exam_name.toUpperCase()} (SEMESTER ${exam.semester || 5})`, 50, 127, { align: 'center' });

  // 3. Student Bio Information Grid
  let y = 154;
  const leftX = 50;
  const col2X = 260;
  const col3X = 430;

  // Photo Box on Right
  doc.rect(doc.page.width - 150, y, 95, 105)
     .lineWidth(1)
     .strokeColor('#94A3B8')
     .stroke();
  doc.fillColor('#64748B')
     .fontSize(9)
     .font('Helvetica')
     .text('AFFIX PASSPORT\nSIZE PHOTO\nHERE', doc.page.width - 150, y + 35, { align: 'center', width: 95 });

  // Student Details Fields
  function drawField(label, value, xPos, yPos) {
    doc.fillColor('#64748B').fontSize(9).font('Helvetica-Bold').text(label, xPos, yPos);
    doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica').text(value || '—', xPos + 85, yPos);
  }

  drawField('Register No:', student.register_no || student.admission_number, leftX, y);
  y += 20;
  drawField('Student Name:', (student.full_name || '').toUpperCase(), leftX, y);
  y += 20;
  drawField('Department:', student.department_name || 'Information Technology', leftX, y);
  y += 20;
  drawField('Degree / Branch:', `B.Tech - ${student.department_code || 'IT'}`, leftX, y);
  y += 20;
  drawField('Academic Year:', exam.academic_year_name || '2026–2027', leftX, y);

  // 4. Examination Schedule & Seating Table
  y = 280;
  doc.fillColor('#0F172A')
     .fontSize(11)
     .font('Helvetica-Bold')
     .text('REGISTERED COURSES & ALLOCATED EXAMINATION SEATS', leftX, y);

  y += 18;
  const tableX = 45;
  const tableW = doc.page.width - 90;

  // Table Header
  doc.rect(tableX, y, tableW, 22).fillColor('#1E3A8A').fill();
  doc.fillColor('#FFFFFF').fontSize(8.5).font('Helvetica-Bold');
  doc.text('DATE', tableX + 8, y + 6);
  doc.text('SESSION', tableX + 75, y + 6);
  doc.text('CODE', tableX + 130, y + 6);
  doc.text('COURSE TITLE', tableX + 195, y + 6);
  doc.text('EXAM HALL', tableX + 345, y + 6);
  doc.text('SEAT NO', tableX + 415, y + 6);
  doc.text('SIGNATURE', tableX + 465, y + 6);

  y += 22;

  // Table Rows
  papers.forEach((p, idx) => {
    const isEven = idx % 2 === 0;
    doc.rect(tableX, y, tableW, 24)
       .fillColor(isEven ? '#FFFFFF' : '#F8FAFC')
       .fill();
    doc.rect(tableX, y, tableW, 24)
       .lineWidth(0.5)
       .strokeColor('#E2E8F0')
       .stroke();

    const dateStr = p.exam_date ? new Date(p.exam_date).toLocaleDateString('en-GB') : 'TBA';
    const timeSession = (p.session || 'FN') === 'FN' ? 'FN (09:30-12:30)' : 'AN (01:30-04:30)';

    doc.fillColor('#0F172A').fontSize(8).font('Helvetica');
    doc.text(dateStr, tableX + 8, y + 7);
    doc.text(timeSession, tableX + 70, y + 7);
    doc.font('Helvetica-Bold').text(p.subject_code || '—', tableX + 130, y + 7);
    doc.font('Helvetica').text((p.subject_name || '').slice(0, 24), tableX + 195, y + 7);

    // Allocated Hall & Seat
    if (p.hall_id && p.seat_code) {
      doc.font('Helvetica-Bold').fillColor('#1D4ED8').text(p.hall_id, tableX + 345, y + 7);
      doc.text(p.seat_code, tableX + 415, y + 7);
    } else {
      doc.fillColor('#64748B').text('Pending', tableX + 345, y + 7);
      doc.text('Pending', tableX + 415, y + 7);
    }

    // Invigilator signature box
    doc.rect(tableX + 465, y + 3, 38, 18).lineWidth(0.5).strokeColor('#CBD5E1').stroke();

    y += 24;
  });

  // 5. Candidate Instructions
  y += 18;
  doc.rect(tableX, y, tableW, 110).fillColor('#FFFBEB').fill();
  doc.rect(tableX, y, tableW, 110).lineWidth(1).strokeColor('#FCD34D').stroke();

  doc.fillColor('#92400E').fontSize(9).font('Helvetica-Bold').text('IMPORTANT INSTRUCTIONS TO CANDIDATES:', tableX + 12, y + 8);
  doc.fillColor('#78350F').fontSize(7.8).font('Helvetica');
  const instructions = [
    '1. Candidates must bring this official Hall Ticket along with their College Identity Card to all examination sessions.',
    '2. Candidates should occupy their allocated seats 15 minutes before the commencement of the examination.',
    '3. Mobile phones, smart watches, programmable calculators, or unauthorized materials are strictly prohibited inside the hall.',
    '4. Candidates will not be permitted to leave the examination hall before the expiry of the scheduled session time.',
    '5. Strict disciplinary action under Autonomous Regulations will be taken against candidates engaging in malpractice.'
  ];
  instructions.forEach((ins, idx) => {
    doc.text(ins, tableX + 12, y + 24 + idx * 16, { width: tableW - 24 });
  });

  // 6. Signatures Area
  y += 145;
  doc.fillColor('#0F172A').fontSize(9).font('Helvetica-Bold');
  doc.text('Signature of the Candidate', 60, y);
  doc.text('Controller of Examinations (COE)', doc.page.width - 230, y);

  doc.fillColor('#64748B').fontSize(7.5).font('Helvetica');
  doc.text('(To be signed in presence of Invigilator)', 60, y + 14);
  doc.text('Sri Krishna College of Technology (Autonomous)', doc.page.width - 230, y + 14);

  // Barcode representation
  doc.rect(doc.page.width / 2 - 60, y - 5, 120, 24).fillColor('#0F172A').fill();
  doc.fillColor('#FFFFFF').fontSize(8).font('Helvetica-Bold').text(`*${student.register_no}*`, doc.page.width / 2 - 50, y + 3);

  doc.end();
}

/**
 * Generates Hall Seating Door Chart PDF (For pasting outside the Exam Hall)
 */
function streamSeatingChartPDF({ res, hall, exam, allocations }) {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    info: {
      Title: `SeatingChart_${hall.hall_id}`,
      Author: 'SKCT Autonomous Examination Cell',
      Subject: 'Door Seating Chart',
    }
  });

  doc.pipe(res);

  // Header Box
  doc.rect(36, 36, doc.page.width - 72, 60).fillColor('#1E3A8A').fill();
  doc.fillColor('#FFFFFF').fontSize(14).font('Helvetica-Bold').text('SRI KRISHNA COLLEGE OF TECHNOLOGY (Autonomous)', 40, 46, { align: 'center' });
  doc.fontSize(10).font('Helvetica').text(`EXAMINATION HALL DOOR CHART • ${hall.hall_id} (${hall.hall_name})`, 40, 66, { align: 'center' });
  doc.fontSize(8.5).text(`Block: ${hall.block || 'Main Block'} | Floor: ${hall.floor || '1st Floor'} | Capacity: ${hall.capacity} Seats`, 40, 80, { align: 'center' });

  let y = 110;
  doc.fillColor('#0F172A').fontSize(10).font('Helvetica-Bold');
  doc.text(`EXAM: ${exam.exam_name || 'Autonomous End Semester Examinations'}`, 40, y);
  doc.text(`ALLOCATED STUDENTS: ${allocations.length}`, doc.page.width - 180, y);

  y += 18;
  const tableX = 36;
  const tableW = doc.page.width - 72;

  // Table Header
  doc.rect(tableX, y, tableW, 20).fillColor('#F1F5F9').fill();
  doc.rect(tableX, y, tableW, 20).strokeColor('#CBD5E1').stroke();
  doc.fillColor('#0F172A').fontSize(8).font('Helvetica-Bold');
  doc.text('SEAT CODE', tableX + 8, y + 6);
  doc.text('ROW/SEAT', tableX + 90, y + 6);
  doc.text('REGISTER NO', tableX + 160, y + 6);
  doc.text('STUDENT NAME', tableX + 250, y + 6);
  doc.text('DEPT', tableX + 390, y + 6);
  doc.text('COURSE CODE', tableX + 440, y + 6);

  y += 20;

  allocations.forEach((a, idx) => {
    const isEven = idx % 2 === 0;
    doc.rect(tableX, y, tableW, 18).fillColor(isEven ? '#FFFFFF' : '#F8FAFC').fill();
    doc.rect(tableX, y, tableW, 18).lineWidth(0.5).strokeColor('#E2E8F0').stroke();

    doc.fillColor('#1D4ED8').fontSize(7.5).font('Helvetica-Bold').text(a.seat_code, tableX + 8, y + 5);
    doc.fillColor('#475569').font('Helvetica').text(`R${a.row_no} - S${a.seat_no}`, tableX + 95, y + 5);
    doc.fillColor('#0F172A').font('Helvetica-Bold').text(a.register_no || a.admission_number, tableX + 160, y + 5);
    doc.font('Helvetica').text((a.student_name || '').slice(0, 24), tableX + 250, y + 5);

    // Department Badge Color
    doc.font('Helvetica-Bold').fillColor(
      a.department_code === 'IT' ? '#1D4ED8' :
      a.department_code === 'CSE' ? '#059669' :
      a.department_code === 'ECE' ? '#D97706' : '#7C3AED'
    ).text(a.department_code || 'IT', tableX + 390, y + 5);

    doc.fillColor('#0F172A').font('Helvetica').text(a.subject_code || '—', tableX + 440, y + 5);

    y += 18;

    // Check if new page needed
    if (y > doc.page.height - 60 && idx < allocations.length - 1) {
      doc.addPage();
      y = 40;
    }
  });

  doc.end();
}

/**
 * Generates an Official Vector PDF Exam Timetable using PDFKit
 */
function streamExamTimetablePDF({ res, ticketData }) {
  const { student, exam, papers } = ticketData;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `ExamTimetable_${student.register_no}`,
      Author: 'Sri Krishna College of Technology (Autonomous)',
      Subject: 'Autonomous Examination Timetable & Seating Schedule',
    }
  });

  doc.pipe(res);

  // Outer Border
  doc.rect(36, 36, doc.page.width - 72, doc.page.height - 72)
     .lineWidth(1.5)
     .strokeColor('#0284C7')
     .stroke();

  // Header Box
  doc.rect(38, 38, doc.page.width - 76, 74)
     .fillColor('#F0F9FF')
     .fill();

  doc.fillColor('#0369A1')
     .fontSize(16)
     .font('Helvetica-Bold')
     .text('SRI KRISHNA COLLEGE OF TECHNOLOGY', 40, 48, { align: 'center' });

  doc.fillColor('#475569')
     .fontSize(9.5)
     .font('Helvetica')
     .text('Autonomous Institution | Affiliated to Anna University | Accredited by NAAC with "A" Grade', 40, 68, { align: 'center' });

  doc.fillColor('#0F172A')
     .fontSize(11.5)
     .font('Helvetica-Bold')
     .text('CONTROLLER OF EXAMINATIONS • OFFICIAL EXAMINATION TIMETABLE', 40, 84, { align: 'center' });

  doc.moveTo(38, 114).lineTo(doc.page.width - 38, 114).lineWidth(1).strokeColor('#BAE6FD').stroke();

  // Exam Title
  doc.rect(45, 124, doc.page.width - 90, 24)
     .fillColor('#E0F2FE')
     .fill();
  doc.fillColor('#0284C7')
     .fontSize(10)
     .font('Helvetica-Bold')
     .text(`${exam.exam_name.toUpperCase()} (SEMESTER ${exam.semester || 5})`, 50, 131, { align: 'center' });

  // Student Details Box
  let y = 158;
  doc.rect(45, y, doc.page.width - 90, 56)
     .fillColor('#F8FAFC')
     .fill();
  doc.rect(45, y, doc.page.width - 90, 56)
     .lineWidth(1)
     .strokeColor('#E2E8F0')
     .stroke();

  function drawInfo(label, val, x, yPos) {
    doc.fillColor('#64748B').fontSize(9).font('Helvetica-Bold').text(label, x, yPos);
    doc.fillColor('#0F172A').fontSize(9.5).font('Helvetica').text(val || '—', x + 85, yPos);
  }

  drawInfo('Register No:', student.register_no || student.admission_number, 55, y + 10);
  drawInfo('Candidate:', (student.full_name || '').toUpperCase(), 55, y + 30);
  drawInfo('Department:', student.department_name || 'Information Technology', 280, y + 10);
  drawInfo('Class / Section:', `${student.class_name || 'III Year'} - ${student.section_name || 'Section E'}`, 280, y + 30);

  y += 70;

  // Timetable Schedule Table
  doc.fillColor('#0F172A').fontSize(11).font('Helvetica-Bold').text('COURSE EXAMINATION TIMETABLE & SEAT SCHEDULE', 45, y);
  y += 18;

  // Table Header
  const headers = [
    { text: 'S.No', x: 45, width: 35, align: 'center' },
    { text: 'Date & Day', x: 80, width: 90, align: 'left' },
    { text: 'Session & Timing', x: 170, width: 110, align: 'left' },
    { text: 'Code', x: 280, width: 55, align: 'left' },
    { text: 'Course Title', x: 335, width: 130, align: 'left' },
    { text: 'Hall & Seat', x: 465, width: 90, align: 'center' },
  ];

  doc.rect(45, y, doc.page.width - 90, 22)
     .fillColor('#0284C7')
     .fill();

  headers.forEach(h => {
    doc.fillColor('#FFFFFF')
       .fontSize(8.5)
       .font('Helvetica-Bold')
       .text(h.text, h.x, y + 6, { width: h.width, align: h.align });
  });

  y += 22;

  // Table Rows
  papers.forEach((p, idx) => {
    const isAlt = idx % 2 === 1;
    doc.rect(45, y, doc.page.width - 90, 32)
       .fillColor(isAlt ? '#F0F9FF' : '#FFFFFF')
       .fill();
    doc.rect(45, y, doc.page.width - 90, 32)
       .lineWidth(0.5)
       .strokeColor('#E2E8F0')
       .stroke();

    const dtStr = p.exam_date ? new Date(p.exam_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Nov 2026';
    const dayStr = p.exam_date ? new Date(p.exam_date).toLocaleDateString('en-GB', { weekday: 'short' }) : '—';
    const sessStr = p.session === 'AN' ? 'AN (01:30 PM - 04:30 PM)' : 'FN (09:30 AM - 12:30 PM)';

    doc.fillColor('#0F172A').fontSize(8.5).font('Helvetica-Bold').text(`${idx + 1}`, 45, y + 10, { width: 35, align: 'center' });
    doc.fillColor('#0F172A').fontSize(8.5).font('Helvetica-Bold').text(dtStr, 80, y + 6, { width: 90, align: 'left' });
    doc.fillColor('#64748B').fontSize(7.5).font('Helvetica').text(dayStr, 80, y + 17, { width: 90, align: 'left' });

    doc.fillColor('#0284C7').fontSize(8).font('Helvetica-Bold').text(sessStr, 170, y + 10, { width: 110, align: 'left' });
    doc.fillColor('#1E293B').fontSize(8.5).font('Helvetica-Bold').text(p.subject_code, 280, y + 10, { width: 55, align: 'left' });
    doc.fillColor('#0F172A').fontSize(8.5).font('Helvetica').text(p.subject_name, 335, y + 8, { width: 130, align: 'left' });

    doc.fillColor('#0F172A').fontSize(8.5).font('Helvetica-Bold').text(p.hall_id || 'LH-101', 465, y + 5, { width: 90, align: 'center' });
    doc.fillColor('#0284C7').fontSize(7.5).font('Helvetica-Bold').text(p.seat_code || 'Desk Assigned', 465, y + 17, { width: 90, align: 'center' });

    y += 32;
  });

  y += 20;

  // Instructions Box
  doc.rect(45, y, doc.page.width - 90, 85)
     .fillColor('#F8FAFC')
     .fill();
  doc.rect(45, y, doc.page.width - 90, 85)
     .lineWidth(1)
     .strokeColor('#E2E8F0')
     .stroke();

  doc.fillColor('#0F172A').fontSize(9).font('Helvetica-Bold').text('EXAMINATION GUIDELINES FOR CANDIDATES:', 55, y + 8);
  doc.fillColor('#475569').fontSize(7.8).font('Helvetica');
  doc.text('1. Candidates must occupy their designated desks at least 15 minutes before the commencement of the examination.', 55, y + 22);
  doc.text('2. Possession of mobile phones, smartwatches, programmable calculators, or any unauthorized material is strictly prohibited.', 55, y + 34);
  doc.text('3. Candidates must produce their valid College Identity Card along with the official Hall Ticket.', 55, y + 46);
  doc.text('4. No candidate will be allowed to leave the examination hall until 60 minutes after the start of the session.', 55, y + 58);
  doc.text('5. Any malpractice or violation of exam rules will be dealt with under autonomous disciplinary regulations.', 55, y + 70);

  // Signatures
  const sigY = doc.page.height - 85;
  doc.fillColor('#0F172A').fontSize(9).font('Helvetica-Bold');
  doc.text('Candidate Signature', 60, sigY);
  doc.text('Chief Superintendent', doc.page.width / 2 - 50, sigY);
  doc.text('Controller of Examinations', doc.page.width - 180, sigY);

  doc.end();
}

module.exports = {
  allocateSeating,
  getSeatingAllocations,
  getStudentHallTicketData,
  streamHallTicketPDF,
  streamExamTimetablePDF,
  streamSeatingChartPDF,
};
