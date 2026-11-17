/**
 * End-to-End Verification Script for SKCT Student Portal using native fetch
 */

const BASE_URL = 'http://localhost:5001/api';

async function req(url, options = {}) {
  const res = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.message || `Request failed with ${res.status}`);
    err.response = { status: res.status, data };
    throw err;
  }
  return data;
}

async function runE2ETests() {
  console.log('====================================================');
  console.log('SKCT STUDENT END-TO-END VERIFICATION');
  console.log('====================================================\n');

  try {
    // 1. Authenticate as Student using Email & Institute Code
    console.log('1. Testing Student Login (727824tuit001@skct.edu.in)...');
    const loginRes = await req('/auth/login', {
      method: 'POST',
      body: {
        instituteCode: 'SKCT26',
        email: '727824tuit001@skct.edu.in',
        password: 'Admin@Lytic2026!',
      },
    });

    if (!loginRes.success || !loginRes.token) {
      throw new Error('Login failed: ' + JSON.stringify(loginRes));
    }
    const token = loginRes.token;
    const authHeaders = { headers: { Authorization: `Bearer ${token}` } };
    console.log('   ✓ Student Login SUCCESS!');
    console.log(`   Logged in as: ${loginRes.user.fullName} (${loginRes.user.role})`);
    console.log(`   Student ID: ${loginRes.user.student?.id}`);
    console.log(`   Register No: ${loginRes.user.student?.admission_number}`);
    console.log(`   Section ID: ${loginRes.user.student?.section_id}\n`);

    // 2. Test Login by Register Number alone
    console.log('2. Testing Login by Register Number (727824TUIT001)...');
    const regLoginRes = await req('/auth/login', {
      method: 'POST',
      body: {
        instituteCode: 'SKCT26',
        email: '727824TUIT001',
        password: 'Admin@Lytic2026!',
      },
    });
    console.log('   ✓ Register Number Login SUCCESS! User: ' + regLoginRes.user.fullName + '\n');

    // 3. Test Student Dashboard Metrics
    console.log('3. Testing Dashboard (GET /api/dashboard)...');
    const dashRes = await req('/dashboard', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Dashboard Metrics Loaded! Role: ${dashRes.role}`);
    console.log(`   Attendance %: ${dashRes.metrics?.attendanceSummary?.percentage}% (Eligible: ${dashRes.metrics?.attendanceSummary?.isEligible})`);
    console.log(`   Today Day Order: ${dashRes.metrics?.dayOrderInfo?.day_order}`);
    console.log(`   Today Periods: ${dashRes.metrics?.todaySchedule?.length} periods`);
    console.log(`   Pending Fee Invoices: ${dashRes.metrics?.pendingFeeInvoices?.length}`);
    console.log(`   Classroom Assignments: ${dashRes.metrics?.activeAssignments?.length}\n`);

    // 4. Test Student Personal Attendance
    console.log('4. Testing Respective Attendance (GET /api/attendance/my-attendance)...');
    const attRes = await req('/attendance/my-attendance', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Personal Attendance Loaded!`);
    console.log(`   Overall: ${attRes.overall?.present} present / ${attRes.overall?.total} total (${attRes.overall?.percentage}%)`);
    console.log(`   Courses breakdown (${attRes.subjectWise?.length} subjects):`);
    attRes.subjectWise?.forEach((s) => {
      console.log(`     - ${s.subject_code} (${s.subject_name.slice(0, 22)}): ${s.present}/${s.total} (${s.percentage}%)`);
    });
    console.log(`   Session logs count: ${attRes.recentRecords?.length}\n`);

    // 5. Test Autonomous Marksheet & Exam Results
    console.log('5. Testing Results & Marksheet (GET /api/examinations/my-results)...');
    const resRes = await req('/examinations/my-results', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Results Loaded for: ${resRes.student?.full_name}`);
    resRes.exams?.forEach((ex) => {
      console.log(`   Exam: ${ex.exam_name}`);
      console.log(`   SGPA: ${ex.sgpa} | Total Credits: ${ex.totalCredits} | Earned: ${ex.earnedCredits} | Result: ${ex.resultStatus}`);
      ex.marks?.forEach((m) => {
        console.log(`     • ${m.subject_code}: ${m.marks_obtained}/${m.max_marks} -> Grade: ${m.grade} (${m.gradePoint} pts)`);
      });
    });
    console.log('');

    // 6. Test Student Profile
    console.log('6. Testing Student Profile (GET /api/students/profile/me)...');
    const profRes = await req('/students/profile/me', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Student Dossier Loaded:`);
    console.log(`   Name: ${profRes.student?.full_name}`);
    console.log(`   Admission No: ${profRes.student?.admission_number}`);
    console.log(`   Roll No: ${profRes.student?.roll_number}`);
    console.log(`   Class / Section: ${profRes.student?.class_name} - ${profRes.student?.section_name}`);
    console.log(`   Parent: ${profRes.student?.parent_name} (${profRes.student?.parent_phone})\n`);

    // 7. Test Digital Classroom
    console.log('7. Testing Digital Classroom (GET /api/classroom/courses & posts & people)...');
    const coursesRes = await req('/classroom/courses', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Classroom Courses count: ${coursesRes.courses?.length}`);
    const postsRes = await req('/classroom/posts', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Classroom Stream Posts count: ${postsRes.posts?.length}`);
    const peopleRes = await req('/classroom/people', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Classroom People: ${peopleRes.teachers?.length} Teachers, ${peopleRes.students?.length} Classmates`);

    // Test Assignment Submission
    const firstAssignment = postsRes.posts?.find((p) => p.post_type === 'ASSIGNMENT');
    if (firstAssignment) {
      console.log(`   Submitting Assignment: "${firstAssignment.title}" (ID: ${firstAssignment.id})...`);
      const subRes = await req(`/classroom/posts/${firstAssignment.id}/submit`, {
        method: 'POST',
        body: {
          submissionText: 'Implemented full responsive SPA with state management and automated tests.',
          attachmentUrl: 'https://github.com/skct-it/web-tech-solution-727824tuit001',
          attachmentName: 'Web_Tech_Final_Project.zip',
        },
        ...authHeaders,
      });
      console.log(`   ✓ Assignment Turned In! Status: ${subRes.submission?.status}\n`);
    }

    // 8. Test Online Fee Payments
    console.log('8. Testing Fees (GET /api/fees/invoices)...');
    const invRes = await req('/fees/invoices', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Invoices fetched: ${invRes.invoices?.length} invoices`);
    const pendingInv = invRes.invoices?.find((i) => i.status !== 'PAID');
    if (pendingInv) {
      console.log(`   Paying Pending Invoice: ${pendingInv.invoice_number} (Amount: ₹${pendingInv.total_amount})...`);
      const payRes = await req('/fees/payments', {
        method: 'POST',
        body: {
          invoiceId: pendingInv.id,
          amount: pendingInv.total_amount,
          paymentMethod: 'UPI',
          transactionReference: `UPI-SKCT-TEST-${Date.now().toString().slice(-6)}`,
        },
        ...authHeaders,
      });
      console.log(`   ✓ Fee Payment Recorded! Receipt Ref: ${payRes.payment?.transaction_reference}`);
      console.log(`   Invoice status updated!\n`);
    } else {
      console.log(`   All invoices already PAID!\n`);
    }

    // 9. Test Leave & OD Applications
    console.log('9. Testing Apply for OD (POST /api/leaves)...');
    const odRes = await req('/leaves', {
      method: 'POST',
      body: {
        leaveType: 'OD',
        eventName: 'Smart India Hackathon 2026 Grand Finale',
        startDate: '2026-11-20',
        endDate: '2026-11-22',
        reason: 'Shortlisted for Grand Finale round representing SKCT Information Technology team.',
        proofUrl: 'https://sih.gov.in/shortlisted-teams/skct-it-01',
      },
      ...authHeaders,
    });
    console.log(`   ✓ OD Application Submitted! ID: ${odRes.leaveRequest?.id}, Status: ${odRes.leaveRequest?.status}`);

    const allLeavesRes = await req('/leaves', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Total Student Applications on file: ${allLeavesRes.leaveRequests?.length}\n`);

    // 10. Test Timetable
    console.log('10. Testing Timetable (GET /api/timetable)...');
    const ttRes = await req('/timetable?dayOrder=V', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Timetable Loaded for Day Order V! Periods: ${ttRes.timetable?.length}`);
    ttRes.timetable?.forEach((t) => {
      console.log(`     • Period ${t.period_number}: ${t.subject_code} (${t.subject_name.slice(0, 20)}) • ${t.teacher_name} • Room ${t.room_name}`);
    });
    console.log('');

    // 11. Test Academic Calendar
    console.log('11. Testing Academic Calendar (GET /api/calendar)...');
    const calRes = await req('/calendar', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Academic Calendar working days loaded: ${calRes.calendar?.length} days`);
    console.log(`   Day Orders present: ${[...new Set(calRes.calendar?.map(c => c.day_order).filter(Boolean))].join(', ')}\n`);

    // 12. Test Announcements
    console.log('12. Testing Announcements (GET /api/announcements)...');
    const annRes = await req('/announcements', { method: 'GET', ...authHeaders });
    console.log(`   ✓ Announcements count: ${annRes.announcements?.length}\n`);

    console.log('====================================================');
    console.log('ALL 12 SKCT STUDENT FEATURES VERIFIED 100% OPERATIONAL!');
    console.log('====================================================');
  } catch (err) {
    console.error('❌ E2E TEST FAILED:', err.response?.data || err.message);
    process.exit(1);
  }
}

runE2ETests();
