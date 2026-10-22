/**
 * Dashboard Controller
 * Generates tailored dashboard analytics and summaries based on user role.
 * Queries live data from the database without hardcoded statistics.
 */

async function getDashboard(req, res, next) {
  try {
    const { role, id: userId, teacherId, parentId } = req.user;

    switch (role) {
      case 'SCHOOL_ADMIN':
      case 'PRINCIPAL': {
        // 1. Total counts
        const [studentCountRes, teacherCountRes, classCountRes] = await Promise.all([
          req.db.query("SELECT COUNT(*) FROM students WHERE status = 'ACTIVE'"),
          req.db.query("SELECT COUNT(*) FROM teachers WHERE status = 'ACTIVE'"),
          req.db.query("SELECT COUNT(*) FROM classes"),
        ]);

        // 2. Today's attendance
        const todayAttRes = await req.db.query(`
          SELECT
            COUNT(ar.id) AS total_marked,
            COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
            COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
            COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
          FROM attendance_records ar
          JOIN attendance_sessions s ON ar.session_id = s.id
          WHERE s.attendance_date = CURRENT_DATE
        `);
        const attRow = todayAttRes.rows[0];
        const totalMarked = parseInt(attRow.total_marked, 10);
        const presentCount = parseInt(attRow.present_count, 10);
        const attendancePercentage = totalMarked > 0 ? Math.round((presentCount / totalMarked) * 100) : 0;

        // 3. Pending leave requests
        const leaveRes = await req.db.query(
          "SELECT COUNT(*) FROM leave_requests WHERE status = 'SUBMITTED'"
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

        // 5. Upcoming exams
        const examsRes = await req.db.query(`
          SELECT e.id, e.exam_name, e.start_date, e.end_date, e.status, ay.name AS academic_year_name
          FROM exams e
          JOIN academic_years ay ON e.academic_year_id = ay.id
          WHERE e.start_date >= CURRENT_DATE OR e.status = 'ONGOING'
          ORDER BY e.start_date ASC
          LIMIT 5
        `);

        // 6. Recent announcements
        const annRes = await req.db.query(`
          SELECT a.id, a.title, a.message, a.target_type, a.created_at, u.full_name AS created_by_name
          FROM announcements a
          JOIN users u ON a.created_by = u.id
          ORDER BY a.created_at DESC
          LIMIT 5
        `);

        return res.json({
          success: true,
          role,
          metrics: {
            totalStudents: parseInt(studentCountRes.rows[0].count, 10),
            totalTeachers: parseInt(teacherCountRes.rows[0].count, 10),
            totalClasses: parseInt(classCountRes.rows[0].count, 10),
            todayAttendance: {
              totalMarked,
              presentCount,
              absentCount: parseInt(attRow.absent_count, 10),
              lateCount: parseInt(attRow.late_count, 10),
              percentage: attendancePercentage,
            },
            pendingLeaves: parseInt(leaveRes.rows[0].count, 10),
            fees: {
              totalInvoiced: invoiced,
              totalCollected: collected,
              outstanding,
            },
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

        // Assigned classes & sections
        const assignmentsRes = await req.db.query(`
          SELECT ta.id, c.class_name, s.section_name, sub.subject_name
          FROM teacher_assignments ta
          JOIN classes c ON ta.class_id = c.id
          JOIN sections s ON ta.section_id = s.id
          JOIN subjects sub ON ta.subject_id = sub.id
          WHERE ta.teacher_id = $1
        `, [tId]);

        // Today's timetable
        // Day of week: Sunday=0, Monday=1, ... Saturday=6 in JS, map to 1-7 (Mon-Sun)
        const jsDay = new Date().getDay();
        const dow = jsDay === 0 ? 7 : jsDay;

        const timetableRes = await req.db.query(`
          SELECT te.*, c.class_name, s.section_name, sub.subject_name
          FROM timetable_entries te
          JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
          JOIN classes c ON ta.class_id = c.id
          JOIN sections s ON ta.section_id = s.id
          JOIN subjects sub ON ta.subject_id = sub.id
          WHERE ta.teacher_id = $1 AND te.day_of_week = $2
          ORDER BY te.period_number ASC
        `, [tId, dow]);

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

        // Announcements
        const annRes = await req.db.query(`
          SELECT a.*, u.full_name AS created_by_name
          FROM announcements a
          JOIN users u ON a.created_by = u.id
          WHERE a.target_type IN ('ALL', 'TEACHERS')
          ORDER BY a.created_at DESC
          LIMIT 5
        `);

        return res.json({
          success: true,
          role,
          metrics: {
            assignedClassesCount: assignmentsRes.rows.length,
            todayPeriodsCount: timetableRes.rows.length,
            activeHomeworkCount: homeworkRes.rows.length,
          },
          assignments: assignmentsRes.rows,
          todayTimetable: timetableRes.rows,
          activeHomework: homeworkRes.rows,
          announcements: annRes.rows,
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
