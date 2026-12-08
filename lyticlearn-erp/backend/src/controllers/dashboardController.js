const { computeSemesterAttendanceAnalytics } = require('../services/attendanceAnalyticsService');

/**
 * Dashboard Controller
 * Generates tailored dashboard analytics and summaries based on user role.
 * Queries live data from the database without hardcoded statistics.
 */

async function getDashboard(req, res, next) {
  try {
    const { role, id: userId, teacherId, parentId } = req.user;
    const { classId } = req.query;

    switch (role) {
      case 'HOD':
      case 'SCHOOL_ADMIN':
      case 'PRINCIPAL': {
        // 1. Total counts & classes list for filtering
        const [studentCountRes, teacherCountRes, classCountRes, classesListRes] = await Promise.all([
          req.db.query("SELECT COUNT(*) AS count FROM students WHERE status = 'ACTIVE'"),
          req.db.query("SELECT COUNT(*) AS count FROM teachers WHERE status = 'ACTIVE'"),
          req.db.query("SELECT COUNT(*) AS count FROM classes"),
          req.db.query(`
            SELECT c.id AS class_id, c.class_name, sec.id AS section_id, sec.section_name
            FROM classes c
            JOIN sections sec ON c.id = sec.class_id
            ORDER BY c.class_name ASC, sec.section_name ASC
          `),
        ]);

        // 2. Today's attendance with optional classId filter
        let attWhere = 'WHERE s.attendance_date = CURRENT_DATE';
        const attParams = [];
        if (classId && classId !== 'ALL') {
          attWhere += ' AND c.id = $1';
          attParams.push(classId);
        }

        const todayAttRes = await req.db.query(`
          SELECT
            COUNT(ar.id) AS total_marked,
            COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
            COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
            COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
          FROM attendance_records ar
          JOIN attendance_sessions s ON ar.session_id = s.id
          JOIN sections sec ON s.section_id = sec.id
          JOIN classes c ON sec.class_id = c.id
          ${attWhere}
        `, attParams);

        let attRow = todayAttRes.rows[0];
        let totalMarked = parseInt(attRow?.total_marked || 0, 10);
        let presentCount = parseInt(attRow?.present_count || 0, 10);
        let absentCount = parseInt(attRow?.absent_count || 0, 10);
        let lateCount = parseInt(attRow?.late_count || 0, 10);

        // Fallback to most recent session date if current date has 0 records
        if (totalMarked === 0) {
          const fallbackRes = await req.db.query(`
            SELECT
              COUNT(ar.id) AS total_marked,
              COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
              COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
              COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
            FROM attendance_records ar
            JOIN attendance_sessions s ON ar.session_id = s.id
            JOIN sections sec ON s.section_id = sec.id
            JOIN classes c ON sec.class_id = c.id
            ${classId && classId !== 'ALL' ? 'WHERE c.id = $1' : ''}
            GROUP BY s.attendance_date
            ORDER BY s.attendance_date DESC
            LIMIT 1;
          `, classId && classId !== 'ALL' ? [classId] : []);

          if (fallbackRes.rows.length > 0) {
            const fRow = fallbackRes.rows[0];
            totalMarked = parseInt(fRow.total_marked || 0, 10);
            presentCount = parseInt(fRow.present_count || 0, 10);
            absentCount = parseInt(fRow.absent_count || 0, 10);
            lateCount = parseInt(fRow.late_count || 0, 10);
          }
        }

        const presentPct = totalMarked > 0 ? Math.round((presentCount / totalMarked) * 100) : 0;
        const absentPct = totalMarked > 0 ? Math.round((absentCount / totalMarked) * 100) : 0;
        const latePct = totalMarked > 0 ? Math.round((lateCount / totalMarked) * 100) : 0;

        // 3. Pending leave requests
        const leaveRes = await req.db.query(
          "SELECT COUNT(*) AS count FROM leave_requests WHERE status = 'SUBMITTED'"
        );

        // 4. Fee collection summary
        const feeRes = await req.db.query(`
          SELECT
            COALESCE(SUM(si.total_amount), 0) AS total_invoiced,
            COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS total_collected
          FROM student_invoices si
          LEFT JOIN payments p ON si.id = p.invoice_id
        `);
        const invoiced = Number(feeRes.rows[0].total_invoiced);
        const collected = Number(feeRes.rows[0].total_collected);
        const outstanding = Math.max(0, invoiced - collected);

        // 5. Section-wise enrollment & attendance summary (split queries to avoid student_enrollments x attendance_records Cartesian product)
        const whereClause = classId && classId !== 'ALL' ? 'WHERE c.id = $1' : '';
        const sectionParams = classId && classId !== 'ALL' ? [classId] : [];

        const [sectionsBaseRes, sectionAttRes] = await Promise.all([
          req.db.query(`
            SELECT sec.id AS section_id, sec.section_name, c.id AS class_id, c.class_name,
                   CASE
                     WHEN u.full_name IS NOT NULL AND u2.full_name IS NOT NULL THEN CONCAT(u.full_name, ' & ', u2.full_name)
                     ELSE COALESCE(u.full_name, u2.full_name)
                   END AS tutor_name,
                   COUNT(se.student_id) AS total_students
            FROM sections sec
            JOIN classes c ON sec.class_id = c.id
            LEFT JOIN teachers t ON sec.class_teacher_id = t.id
            LEFT JOIN users u ON t.user_id = u.id
            LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
            LEFT JOIN users u2 ON t2.user_id = u2.id
            LEFT JOIN student_enrollments se ON sec.id = se.section_id AND se.status = 'ACTIVE'
            ${whereClause}
            GROUP BY sec.id, sec.section_name, c.id, c.class_name, u.full_name, u2.full_name
            ORDER BY c.class_name ASC, sec.section_name ASC
          `, sectionParams),
          req.db.query(`
            SELECT sess.section_id,
                   COUNT(ar.id) AS total_records,
                   COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_records
            FROM attendance_sessions sess
            JOIN attendance_records ar ON sess.id = ar.session_id
            JOIN sections sec ON sess.section_id = sec.id
            JOIN classes c ON sec.class_id = c.id
            ${whereClause}
            GROUP BY sess.section_id
          `, sectionParams),
        ]);

        const attBySection = {};
        for (const row of sectionAttRes.rows) {
          attBySection[row.section_id] = {
            total: parseInt(row.total_records || 0, 10),
            present: parseInt(row.present_records || 0, 10),
          };
        }

        const sectionsSummary = sectionsBaseRes.rows.map(r => {
          const att = attBySection[r.section_id] || { total: 0, present: 0 };
          return {
            sectionId: r.section_id,
            sectionName: r.section_name,
            classId: r.class_id,
            className: r.class_name,
            tutorName: r.tutor_name || null,
            totalStudents: parseInt(r.total_students || 0, 10),
            attendancePercentage: att.total > 0 ? Math.round((att.present / att.total) * 1000) / 10 : null,
          };
        });

        // 6. Upcoming exams
        const examsRes = await req.db.query(`
          SELECT e.id, e.exam_name, e.start_date, e.end_date, e.status, ay.name AS academic_year_name
          FROM exams e
          JOIN academic_years ay ON e.academic_year_id = ay.id
          WHERE e.start_date >= CURRENT_DATE OR e.status = 'ONGOING'
          ORDER BY e.start_date ASC
          LIMIT 5
        `);

        // 7. Recent announcements
        const annRes = await req.db.query(`
          SELECT a.id, a.title, a.message, a.target_type, a.created_at, u.full_name AS created_by_name
          FROM announcements a
          JOIN users u ON a.created_by = u.id
          ORDER BY a.created_at DESC
          LIMIT 10
        `);

        const pendingLeavesCount = parseInt(leaveRes.rows[0]?.count || leaveRes.rows[0]?.['COUNT(*)'] || 0, 10);

        const semesterAnalytics = await computeSemesterAttendanceAnalytics(
          req.db,
          classId && classId !== 'ALL' ? {} : {},
          req.user
        );

        return res.json({
          success: true,
          role,
          classes: classesListRes.rows,
          sectionsSummary,
          selectedClassId: classId || 'ALL',
          metrics: {
            totalStudents: parseInt(studentCountRes.rows[0]?.count || studentCountRes.rows[0]?.['COUNT(*)'] || 0, 10),
            totalTeachers: parseInt(teacherCountRes.rows[0]?.count || teacherCountRes.rows[0]?.['COUNT(*)'] || 0, 10),
            totalClasses: parseInt(classCountRes.rows[0]?.count || classCountRes.rows[0]?.['COUNT(*)'] || 0, 10),
            pendingLeaves: pendingLeavesCount,
            todayAttendance: {
              totalMarked,
              presentCount,
              absentCount,
              lateCount,
              presentPct,
              absentPct,
              latePct,
              percentage: presentPct,
            },
            fees: {
              totalInvoiced: invoiced,
              totalCollected: collected,
              outstanding,
            },
          },
          semesterAnalytics: {
            kpis: semesterAnalytics.kpis,
            sectionComparison: semesterAnalytics.sectionComparison,
            subjectSummary: semesterAnalytics.subjectSummary,
            sourceDiscrepancies: semesterAnalytics.sourceDiscrepancies,
          },
          upcomingExams: examsRes.rows,
          recentAnnouncements: annRes.rows,
        });
      }

      case 'TEACHER': {
        let tId = teacherId;
        if (!tId) {
          const tRes = await req.db.query('SELECT id FROM teachers WHERE user_id = $1', [userId]);
          tId = tRes.rows[0]?.id;
        }

        // Teacher basic profile & user details
        const teacherProfileRes = await req.db.query(`
          SELECT t.id, t.employee_number, t.department, u.full_name, u.email, u.phone
          FROM teachers t
          JOIN users u ON t.user_id = u.id
          WHERE t.id = $1
        `, [tId]);
        const teacherProfile = teacherProfileRes.rows[0] || {};

        // Assigned classes & sections
        const assignmentsRes = await req.db.query(`
          SELECT ta.id, c.class_name, s.section_name, sub.subject_name, sub.subject_code
          FROM teacher_assignments ta
          JOIN classes c ON ta.class_id = c.id
          JOIN sections s ON ta.section_id = s.id
          JOIN subjects sub ON ta.subject_id = sub.id
          WHERE ta.teacher_id = $1
        `, [tId]);

        // Academic Calendar & Day Order
        const calRes = await req.db.query(`
          SELECT day_order, day_name, is_working_day, is_holiday, activity, working_day_count
          FROM academic_calendar
          WHERE calendar_date = CURRENT_DATE
          LIMIT 1;
        `);
        const todayCal = calRes.rows[0] || null;
        const dayOrder = todayCal?.day_order || null;

        // Day of week: Sunday=0, Monday=1, ... Saturday=6 in JS, map to 1-7 (Mon-Sun)
        const jsDay = new Date().getDay();
        const dow = jsDay === 0 ? 7 : jsDay;

        // Today's timetable (matched by current Day Order or day_of_week)
        const timetableRes = dayOrder
          ? await req.db.query(`
              SELECT te.*, c.class_name, s.section_name, sub.subject_name, sub.subject_code,
                     to_char(te.start_time, 'HH12:MI AM') AS formatted_start_time,
                     to_char(te.end_time, 'HH12:MI AM') AS formatted_end_time
              FROM timetable_entries te
              JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
              JOIN classes c ON ta.class_id = c.id
              JOIN sections s ON ta.section_id = s.id
              JOIN subjects sub ON ta.subject_id = sub.id
              WHERE ta.teacher_id = $1 AND (te.day_order = $2 OR (te.day_order IS NULL AND te.day_of_week = $3))
              ORDER BY te.period_number ASC
            `, [tId, dayOrder, dow])
          : await req.db.query(`
              SELECT te.*, c.class_name, s.section_name, sub.subject_name, sub.subject_code,
                     to_char(te.start_time, 'HH12:MI AM') AS formatted_start_time,
                     to_char(te.end_time, 'HH12:MI AM') AS formatted_end_time
              FROM timetable_entries te
              JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
              JOIN classes c ON ta.class_id = c.id
              JOIN sections s ON ta.section_id = s.id
              JOIN subjects sub ON ta.subject_id = sub.id
              WHERE ta.teacher_id = $1 AND te.day_order IS NULL AND te.day_of_week = $2
              ORDER BY te.period_number ASC
            `, [tId, dow]);

        // All weekly timetable entries for this teacher
        const allTimetableRes = await req.db.query(`
          SELECT te.*, c.class_name, s.section_name, sub.subject_name, sub.subject_code
          FROM timetable_entries te
          JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
          JOIN classes c ON ta.class_id = c.id
          JOIN sections s ON ta.section_id = s.id
          JOIN subjects sub ON ta.subject_id = sub.id
          WHERE ta.teacher_id = $1
          ORDER BY te.day_order, te.period_number ASC
        `, [tId]);

        // Tutored section (Class Tutor / Mentorship)
        let tutoredSection = null;
        const tutorRes = await req.db.query(`
          SELECT s.id AS section_id, s.section_name, c.class_name,
                 (SELECT COUNT(*) FROM student_enrollments se WHERE se.section_id = s.id AND se.status = 'ACTIVE') AS total_students
          FROM sections s
          JOIN classes c ON s.class_id = c.id
          WHERE s.class_teacher_id = $1 OR s.co_class_teacher_id = $1
          LIMIT 1
        `, [tId]);

        let pendingLeavesCount = 0;
        if (tutorRes.rows.length > 0) {
          const secRow = tutorRes.rows[0];
          const leavesCountRes = await req.db.query(`
            SELECT COUNT(*) AS count FROM leave_requests lr
            JOIN student_enrollments se ON lr.student_id = se.student_id
            WHERE se.section_id = $1 AND lr.status IN ('PENDING', 'SUBMITTED')
          `, [secRow.section_id]);
          pendingLeavesCount = parseInt(leavesCountRes.rows[0]?.count || 0, 10);
          const totalInSec = parseInt(secRow.total_students || 0, 10);

          tutoredSection = {
            sectionId: secRow.section_id,
            sectionName: secRow.section_name,
            className: secRow.class_name,
            totalStudents: totalInSec,
            menteesCount: totalInSec,
            pendingLeavesCount
          };
        }

        // Pending homework created
        const homeworkRes = await req.db.query(`
          SELECT h.*, c.class_name, s.section_name, sub.subject_name
          FROM homework h
          JOIN teacher_assignments ta ON h.teacher_assignment_id = ta.id
          JOIN classes c ON ta.class_id = c.id
          JOIN sections s ON ta.section_id = s.id
          JOIN subjects sub ON ta.subject_id = sub.id
          WHERE ta.teacher_id = $1 AND (h.due_date >= CURRENT_DATE OR h.due_date IS NULL)
          ORDER BY h.due_date ASC
          LIMIT 5
        `, [tId]);

        // Announcements (Campus, Department & Teacher Bulletins)
        const annRes = await req.db.query(`
          SELECT a.*, u.full_name AS created_by_name
          FROM announcements a
          JOIN users u ON a.created_by = u.id
          WHERE a.target_type IN ('ALL', 'TEACHERS', 'SCHOOL')
          ORDER BY a.created_at DESC
          LIMIT 6
        `);

        const semesterAnalytics = await computeSemesterAttendanceAnalytics(req.db, {}, req.user);

        return res.json({
          success: true,
          role,
          teacherProfile,
          semesterAnalytics: {
            kpis: semesterAnalytics.kpis,
            sectionComparison: semesterAnalytics.sectionComparison,
            subjectSummary: semesterAnalytics.subjectSummary,
            sourceDiscrepancies: semesterAnalytics.sourceDiscrepancies,
          },
          todayCal: {
            dayOrder: todayCal?.day_order || null,
            dayName: todayCal?.day_name || null,
            workingDayCount: todayCal?.working_day_count || null,
            isWorkingDay: todayCal?.is_working_day ?? null,
            isHoliday: todayCal?.is_holiday ?? null,
            activity: todayCal?.activity || null
          },
          metrics: {
            assignedClassesCount: new Set(assignmentsRes.rows.map(r => r.section_id || r.section_name).filter(Boolean)).size,
            todayPeriodsCount: timetableRes.rows.length,
            weeklyTeachingHours: allTimetableRes.rows.length,
            activeHomeworkCount: homeworkRes.rows.length,
            menteesCount: tutoredSection ? tutoredSection.menteesCount : 0,
            pendingLeavesCount: pendingLeavesCount || (tutoredSection?.pendingLeavesCount ?? 0)
          },
          assignments: assignmentsRes.rows,
          todayTimetable: timetableRes.rows,
          allTimetable: allTimetableRes.rows,
          activeHomework: homeworkRes.rows,
          announcements: annRes.rows,
          tutoredSection
        });
      }

      case 'PARENT': {
        let pId = parentId;
        if (!pId) {
          const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1', [userId]);
          pId = pRes.rows[0]?.id;
        }

        // Linked children
        const childrenRes = await req.db.query(`
          SELECT s.*, ps.relationship, ps.can_view_fees, ps.can_submit_leave,
                 c.class_name, sec.section_name, sec.id AS section_id, se.roll_number
          FROM parent_students ps
          JOIN students s ON ps.student_id = s.id
          LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
          LEFT JOIN classes c ON se.class_id = c.id
          LEFT JOIN sections sec ON se.section_id = sec.id
          WHERE ps.parent_id = $1
        `, [pId]);

        const children = childrenRes.rows;
        const studentIds = children.map(c => c.id);

        let feeInvoices = [];
        let attendanceStats = [];
        let upcomingHomework = [];

        if (studentIds.length > 0) {
          // Invoices
          const invRes = await req.db.query(`
            SELECT si.*, st.full_name AS student_name
            FROM student_invoices si
            JOIN students st ON si.student_id = st.id
            WHERE si.student_id = ANY($1)
            ORDER BY si.created_at DESC
            LIMIT 5
          `, [studentIds]);
          feeInvoices = invRes.rows;

          // Attendance summary per child
          const attRes = await req.db.query(`
            SELECT
              ar.student_id,
              COUNT(ar.id) AS total_days,
              COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_days
            FROM attendance_records ar
            WHERE ar.student_id = ANY($1)
            GROUP BY ar.student_id
          `, [studentIds]);
          attendanceStats = attRes.rows;

          // Homework for children's sections
          const sectionIds = children.map(c => c.section_id).filter(Boolean);
          if (sectionIds.length > 0) {
            const hwRes = await req.db.query(`
              SELECT h.*, c.class_name, s.section_name, sub.subject_name
              FROM homework h
              JOIN teacher_assignments ta ON h.teacher_assignment_id = ta.id
              JOIN classes c ON ta.class_id = c.id
              JOIN sections s ON ta.section_id = s.id
              JOIN subjects sub ON ta.subject_id = sub.id
              WHERE s.id = ANY($1) AND (h.due_date >= CURRENT_DATE OR h.due_date IS NULL)
              ORDER BY h.due_date ASC
              LIMIT 5
            `, [sectionIds]);
            upcomingHomework = hwRes.rows;
          }
        }

        const annRes = await req.db.query(`
          SELECT a.*, u.full_name AS created_by_name
          FROM announcements a
          JOIN users u ON a.created_by = u.id
          WHERE a.target_type IN ('ALL', 'PARENTS')
          ORDER BY a.created_at DESC
          LIMIT 5
        `);

        return res.json({
          success: true,
          role,
          children,
          feeInvoices,
          attendanceStats,
          upcomingHomework,
          announcements: annRes.rows,
        });
      }

      case 'STUDENT': {
        let studentId = req.user.studentId;
        if (!studentId) {
          const sRes = await req.db.query(
            'SELECT id FROM students WHERE user_id = $1 OR LOWER(admission_number) = LOWER(SPLIT_PART($2, \'@\', 1)) LIMIT 1',
            [userId, req.user.email]
          );
          studentId = sRes.rows[0]?.id;
        }

        if (!studentId) {
          return res.json({
            success: true,
            role,
            message: 'Student record not found.',
          });
        }

        // 1. Student & Section Info
        const profileRes = await req.db.query(`
          SELECT s.id, s.admission_number, s.full_name, s.gender, s.blood_group,
                 se.roll_number, c.id AS class_id, c.class_name,
                 sec.id AS section_id, sec.section_name,
                 ay.name AS academic_year,
                 CASE
                   WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
                   ELSE COALESCE(tu.full_name, tu2.full_name)
                 END AS class_teacher
          FROM students s
          JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
          JOIN classes c ON se.class_id = c.id
          JOIN sections sec ON se.section_id = sec.id
          JOIN academic_years ay ON se.academic_year_id = ay.id
          LEFT JOIN teachers t ON sec.class_teacher_id = t.id
          LEFT JOIN users tu ON t.user_id = tu.id
          LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
          LEFT JOIN users tu2 ON t2.user_id = tu2.id
          WHERE s.id = $1
          LIMIT 1;
        `, [studentId]);
        const studentInfo = profileRes.rows[0];
        const sectionId = studentInfo?.section_id;

        // 2. Personal Attendance Metrics
        const attRes = await req.db.query(`
          SELECT
            COUNT(ar.id) AS total_sessions,
            COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
            COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
            COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
          FROM attendance_records ar
          WHERE ar.student_id = $1
        `, [studentId]);
        const aRow = attRes.rows[0];
        const totalSessions = parseInt(aRow?.total_sessions || 0, 10);
        const presentCount = parseInt(aRow?.present_count || 0, 10);
        const absentCount = parseInt(aRow?.absent_count || 0, 10);
        const lateCount = parseInt(aRow?.late_count || 0, 10);
        const attendancePercentage = totalSessions > 0 ? Number(((presentCount / totalSessions) * 100).toFixed(1)) : 100.0;

        // 2b. Subject-wise Attendance Breakdown for Student
        const subjectAttRes = await req.db.query(`
          SELECT s.id, s.subject_code, s.subject_name, u.full_name AS teacher_name,
                 COUNT(ar.id) AS total_conducted,
                 COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS attended,
                 COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS missed,
                 COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late
          FROM subjects s
          JOIN teacher_assignments ta ON s.id = ta.subject_id
          JOIN teachers t ON ta.teacher_id = t.id
          JOIN users u ON t.user_id = u.id
          JOIN student_enrollments se ON se.section_id = ta.section_id AND se.student_id = $1
          LEFT JOIN attendance_sessions att ON att.section_id = ta.section_id AND att.period_number > 0
          LEFT JOIN attendance_records ar ON ar.session_id = att.id AND ar.student_id = $1
          GROUP BY s.id, s.subject_code, s.subject_name, u.full_name
          ORDER BY s.subject_code ASC
        `, [studentId]);

        const subjectAttendance = subjectAttRes.rows.map(sub => {
          const conducted = parseInt(sub.total_conducted, 10) || 0;
          const att = parseInt(sub.attended, 10) || 0;
          const pct = conducted > 0 ? Number(((att / conducted) * 100).toFixed(1)) : 100.0;
          return {
            subject_code: sub.subject_code,
            subject_name: sub.subject_name,
            teacher_name: sub.teacher_name,
            present: att,
            total: conducted,
            percentage: pct,
            isEligible: pct >= 75.0,
          };
        });

        // 3. Today's Day Order and Today's Schedule
        const calRes = await req.db.query(`
          SELECT day_order, day_name, is_working_day, is_holiday, activity
          FROM academic_calendar
          WHERE calendar_date = CURRENT_DATE
          LIMIT 1;
        `);
        const todayCal = calRes.rows[0] || null;
        const dayOrder = todayCal?.day_order || null;

        let todaySchedule = [];
        if (sectionId && dayOrder) {
          const scheduleRes = await req.db.query(`
            SELECT te.period_number, te.day_order,
                   to_char(te.start_time, 'HH12:MI AM') AS start_time,
                   to_char(te.end_time, 'HH12:MI AM') AS end_time,
                   te.room_name,
                   sub.subject_code, sub.subject_name,
                   u.full_name AS teacher_name
            FROM timetable_entries te
            JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
            JOIN subjects sub ON ta.subject_id = sub.id
            JOIN teachers t ON ta.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            WHERE ta.section_id = $1 AND te.day_order = $2
            ORDER BY te.period_number ASC;
          `, [sectionId, dayOrder]);
          todaySchedule = scheduleRes.rows;
        }

        // 4. Invoices / Pending Fees
        const invRes = await req.db.query(`
          SELECT si.id, si.invoice_number, to_char(si.issue_date, 'YYYY-MM-DD') AS issue_date,
                 to_char(si.due_date, 'YYYY-MM-DD') AS due_date, si.total_amount, si.status,
                 COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS amount_paid
          FROM student_invoices si
          LEFT JOIN payments p ON si.id = p.invoice_id
          WHERE si.student_id = $1
          GROUP BY si.id, si.invoice_number, si.issue_date, si.due_date, si.total_amount, si.status
          ORDER BY si.created_at DESC;
        `, [studentId]);

        // 5. Digital Classroom assignments / upcoming deadlines
        let upcomingAssignments = [];
        if (sectionId) {
          const assignRes = await req.db.query(`
            SELECT cp.id, cp.title, cp.post_type, to_char(cp.due_date, 'YYYY-MM-DD HH24:MI') AS due_date,
                   cp.max_points, sub.subject_code, sub.subject_name,
                   cs.status AS my_submission_status
            FROM classroom_posts cp
            JOIN subjects sub ON cp.subject_id = sub.id
            LEFT JOIN classroom_submissions cs ON cp.id = cs.post_id AND cs.student_id = $1
            WHERE cp.section_id = $2 AND (cp.post_type = 'ASSIGNMENT' OR cp.post_type = 'MATERIAL')
            ORDER BY cp.created_at DESC
            LIMIT 5;
          `, [studentId, sectionId]);
          upcomingAssignments = assignRes.rows;
        }

        // 6. Recent Announcements
        const annRes = await req.db.query(`
          SELECT id, title, message, target_type, to_char(published_at, 'YYYY-MM-DD') AS published_at
          FROM announcements
          WHERE target_type IN ('ALL', 'SCHOOL')
          ORDER BY published_at DESC, created_at DESC
          LIMIT 4;
        `);

        // 7. Examination GPA & Semester History from real DB marks
        const marksHistoryRes = await req.db.query(`
          SELECT e.id AS exam_id, e.exam_name, e.status, e.start_date,
                 sm.marks_obtained, es.max_marks, es.pass_marks, sub.subject_code
          FROM student_marks sm
          JOIN exam_subjects es ON sm.exam_subject_id = es.id
          JOIN exams e ON es.exam_id = e.id
          JOIN subjects sub ON es.subject_id = sub.id
          WHERE sm.student_id = $1
          ORDER BY e.start_date ASC, sub.subject_code ASC
        `, [studentId]);

        const examGroups = {};
        for (const r of marksHistoryRes.rows) {
          if (!examGroups[r.exam_id]) {
            examGroups[r.exam_id] = {
              examId: r.exam_id,
              examName: r.exam_name,
              status: r.status,
              startDate: r.start_date,
              totalMarks: 0,
              coursesCount: 0,
              weightedPoints: 0,
              totalCredits: 0,
              arrears: 0,
            };
          }
          const m = Number(r.marks_obtained);
          const maxM = Number(r.max_marks) || 100;
          const pct = maxM > 0 ? (m / maxM) * 100 : 0;
          let gp = 0;
          if (pct >= 90) gp = 10;
          else if (pct >= 80) gp = 9;
          else if (pct >= 70) gp = 8;
          else if (pct >= 60) gp = 7;
          else if (pct >= 50) gp = 6;
          if (m < Number(r.pass_marks || 50)) examGroups[r.exam_id].arrears += 1;

          const credit = (r.subject_code || '').includes('505') || r.subject_code === 'IT301' ? 4 : 3;
          examGroups[r.exam_id].totalMarks += m;
          examGroups[r.exam_id].coursesCount += 1;
          examGroups[r.exam_id].weightedPoints += gp * credit;
          examGroups[r.exam_id].totalCredits += credit;
        }

        const semesterHistory = Object.values(examGroups).map((eg, i, arr) => {
          const sgpa = eg.totalCredits > 0 ? Number((eg.weightedPoints / eg.totalCredits).toFixed(2)) : 0;
          return {
            semester: eg.examName,
            code: eg.examName,
            term: eg.startDate || null,
            sgpa,
            credits: eg.totalCredits,
            earnedCredits: eg.arrears === 0 ? eg.totalCredits : 0,
            coursesCount: eg.coursesCount,
            status: eg.arrears === 0 ? 'PASS' : 'RA',
            isCurrent: i === arr.length - 1,
          };
        });

        const totalCreditsRegistered = semesterHistory.reduce((acc, s) => acc + s.credits, 0);
        const totalCreditsEarned = semesterHistory.reduce((acc, s) => acc + s.earnedCredits, 0);
        const totalArrears = Object.values(examGroups).reduce((acc, s) => acc + s.arrears, 0);
        const cumulativeCgpa = semesterHistory.length > 0
          ? Number((semesterHistory.reduce((acc, s) => acc + s.sgpa, 0) / semesterHistory.length).toFixed(2))
          : null;
        const highestSgpa = semesterHistory.length > 0
          ? Math.max(...semesterHistory.map(s => s.sgpa))
          : null;
        const latestExam = semesterHistory.length > 0 ? {
          exam_name: semesterHistory[semesterHistory.length - 1].semester,
          sgpa: semesterHistory[semesterHistory.length - 1].sgpa,
          subjects_count: semesterHistory[semesterHistory.length - 1].coursesCount,
        } : null;

        // 8. Recent Leave / OD requests
        const leaveRes = await req.db.query(`
          SELECT id, leave_type, event_name, reason,
                 to_char(start_date, 'YYYY-MM-DD') AS start_date,
                 to_char(end_date, 'YYYY-MM-DD') AS end_date,
                 status, reviewer_remarks
          FROM leave_requests
          WHERE student_id = $1
          ORDER BY created_at DESC
          LIMIT 3;
        `, [studentId]);

        return res.json({
          success: true,
          role,
          student: studentInfo,
          metrics: {
            totalSessions,
            presentCount,
            absentCount,
            lateCount,
            attendancePercentage,
            isExamEligible: attendancePercentage >= 75.0,
            subjectAttendance: subjectAttendance.slice(0, 6),
            pendingFeesCount: invRes.rows.filter(i => i.status === 'UNPAID' || i.status === 'PARTIAL').length,
            latestGpa: latestExam ? latestExam.sgpa : null,
            academicPerformance: semesterHistory.length > 0 ? {
              cumulativeCgpa,
              totalCreditsEarned,
              totalCreditsRegistered,
              standing: cumulativeCgpa >= 8.5 ? 'First Class with Distinction' : cumulativeCgpa >= 6.5 ? 'First Class' : 'Second Class',
              classification: cumulativeCgpa >= 8.5 ? 'DISTINCTION' : 'REGULAR',
              arrearsCount: totalArrears,
              highestSgpa,
              semesterHistory,
            } : null,
          },
          todaySchedule: {
            dayOrder,
            dayName: todayCal?.day_name || null,
            activity: todayCal?.activity || null,
            periods: todaySchedule,
          },
          invoices: invRes.rows,
          assignments: upcomingAssignments,
          announcements: annRes.rows,
          latestExam,
          recentLeaves: leaveRes.rows,
        });
      }

      case 'ACCOUNTANT': {
        const feeRes = await req.db.query(`
          SELECT
            COALESCE(SUM(si.total_amount), 0) AS total_invoiced,
            COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS total_collected,
            COUNT(DISTINCT si.id) AS total_invoices,
            COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'PAID') AS paid_invoices,
            COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'UNPAID') AS unpaid_invoices,
            COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'PARTIAL') AS partial_invoices
          FROM student_invoices si
          LEFT JOIN payments p ON si.id = p.invoice_id
        `);
        const row = feeRes.rows[0];
        const invoiced = Number(row.total_invoiced);
        const collected = Number(row.total_collected);

        // Recent payments
        const recentPaymentsRes = await req.db.query(`
          SELECT p.*, si.invoice_number, st.full_name AS student_name, st.admission_number
          FROM payments p
          JOIN student_invoices si ON p.invoice_id = si.id
          JOIN students st ON si.student_id = st.id
          ORDER BY p.paid_at DESC, p.created_at DESC
          LIMIT 10
        `);

        return res.json({
          success: true,
          role,
          metrics: {
            totalInvoiced: invoiced,
            totalCollected: collected,
            outstandingBalance: Math.max(0, invoiced - collected),
            totalInvoices: parseInt(row.total_invoices, 10),
            paidInvoices: parseInt(row.paid_invoices, 10),
            unpaidInvoices: parseInt(row.unpaid_invoices, 10),
            partialInvoices: parseInt(row.partial_invoices, 10),
          },
          recentPayments: recentPaymentsRes.rows,
        });
      }

      default: {
        return res.json({
          success: true,
          role: role || 'USER',
          message: 'Welcome to LyticLearn ERP.',
        });
      }
    }
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard };
