const {
  computeSemesterAttendanceAnalytics,
  SEMESTER_DEFAULT_START,
  SEMESTER_DEFAULT_END,
} = require('../services/attendanceAnalyticsService');
const { buildAttendanceExcelWorkbook } = require('../services/attendanceExcelService');

/**
 * Report Controller
 * Generates aggregated analytical reports for students, attendance, and finances.
 */

async function getStudentReport(req, res, next) {
  try {
    const classDistribution = await req.db.query(`
      SELECT c.class_name, COUNT(se.student_id) AS student_count
      FROM classes c
      LEFT JOIN student_enrollments se ON c.id = se.class_id AND se.status = 'ACTIVE'
      GROUP BY c.class_name
      ORDER BY c.class_name ASC
    `);

    const genderDistribution = await req.db.query(`
      SELECT COALESCE(gender, 'Unspecified') AS gender, COUNT(*) AS count
      FROM students
      WHERE status = 'ACTIVE'
      GROUP BY gender
    `);

    res.json({
      success: true,
      report: {
        classDistribution: classDistribution.rows,
        genderDistribution: genderDistribution.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getAttendanceReport(req, res, next) {
  try {
    const { startDate, endDate } = req.query;

    const sectionAttendance = await req.db.query(`
      SELECT c.class_name, s.section_name,
             COUNT(ar.id) AS total_records,
             COUNT(CASE WHEN ar.status = 'PRESENT' THEN 1 END) AS present_count,
             COUNT(CASE WHEN ar.status = 'ABSENT' THEN 1 END) AS absent_count,
             COUNT(CASE WHEN ar.status = 'LATE' THEN 1 END) AS late_count
      FROM sections s
      JOIN classes c ON s.class_id = c.id
      JOIN attendance_sessions att ON s.id = att.section_id
      LEFT JOIN attendance_records ar ON att.id = ar.session_id
      WHERE ($1::date IS NULL OR att.attendance_date >= $1::date)
        AND ($2::date IS NULL OR att.attendance_date <= $2::date)
      GROUP BY c.class_name, s.section_name
      ORDER BY c.class_name, s.section_name
    `, [startDate || null, endDate || null]);

    res.json({
      success: true,
      report: {
        sectionAttendance: sectionAttendance.rows.map(r => {
          const total = parseInt(r.total_records, 10);
          const present = parseInt(r.present_count, 10);
          return {
            ...r,
            percentage: total > 0 ? Math.round((present / total) * 100) : 0,
          };
        }),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getFeeReport(req, res, next) {
  try {
    const classFeeBreakdown = await req.db.query(`
      SELECT c.class_name,
             COALESCE(SUM(si.total_amount), 0) AS total_invoiced,
             COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS total_collected
      FROM classes c
      LEFT JOIN student_enrollments se ON c.id = se.class_id AND se.status = 'ACTIVE'
      LEFT JOIN student_invoices si ON se.student_id = si.student_id
      LEFT JOIN payments p ON si.id = p.invoice_id
      GROUP BY c.class_name
      ORDER BY c.class_name ASC
    `);

    res.json({
      success: true,
      report: {
        classFeeBreakdown: classFeeBreakdown.rows.map(r => ({
          className: r.class_name,
          invoiced: Number(r.total_invoiced),
          collected: Number(r.total_collected),
          outstanding: Math.max(0, Number(r.total_invoiced) - Number(r.total_collected)),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

function resolveReportDateFilters(query) {
  const reportType = String(query.reportType || 'complete').toLowerCase();
  const base = { ...query };

  if (reportType === 'daily_absentee') {
    const day = query.date || query.startDate || new Date().toISOString().slice(0, 10);
    base.startDate = day;
    base.endDate = day;
  } else if (reportType === 'weekly_absentee' && !query.startDate) {
    const end = query.endDate ? new Date(query.endDate) : new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    base.startDate = start.toISOString().slice(0, 10);
    base.endDate = end.toISOString().slice(0, 10);
  } else if (reportType === 'monthly_absentee' && !query.startDate) {
    if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
      const [y, m] = query.month.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      base.startDate = `${query.month}-01`;
      base.endDate = `${query.month}-${String(lastDay).padStart(2, '0')}`;
    } else {
      const now = new Date();
      const ym = now.toISOString().slice(0, 7);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      base.startDate = `${ym}-01`;
      base.endDate = `${ym}-${String(lastDay).padStart(2, '0')}`;
    }
  } else {
    base.startDate = query.startDate || SEMESTER_DEFAULT_START;
    base.endDate = query.endDate || SEMESTER_DEFAULT_END;
  }

  return { reportType, filters: base };
}

async function getAttendanceAnalytics(req, res, next) {
  try {
    const { filters } = resolveReportDateFilters(req.query);
    const analytics = await computeSemesterAttendanceAnalytics(req.db, filters, req.user);
    res.json({
      success: true,
      analytics,
    });
  } catch (err) {
    next(err);
  }
}

async function exportAttendanceExcel(req, res, next) {
  try {
    const { reportType, filters } = resolveReportDateFilters(req.query);
    const analytics = await computeSemesterAttendanceAnalytics(req.db, filters, req.user);
    const { buffer, filename } = await buildAttendanceExcelWorkbook(analytics, reportType);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
}

async function getStudentAttendanceSearch(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, students: [] });
    }
    const like = `%${q}%`;
    const stuRes = await req.db.query(
      `SELECT s.id, s.full_name, s.admission_number, se.roll_number, sec.section_name
       FROM students s
       LEFT JOIN student_enrollments se ON se.student_id = s.id AND se.status = 'ACTIVE'
       LEFT JOIN sections sec ON sec.id = se.section_id
       WHERE s.full_name LIKE $1 OR s.admission_number LIKE $1 OR se.roll_number LIKE $1
       ORDER BY s.admission_number
       LIMIT 10`,
      [like]
    );

    const results = [];
    for (const stu of stuRes.rows) {
      const recRes = await req.db.query(
        `SELECT sess.attendance_date, sess.period_number, ar.status, sub.subject_name
         FROM attendance_records ar
         JOIN attendance_sessions sess ON sess.id = ar.session_id
         LEFT JOIN timetable_entries te ON te.id = sess.timetable_entry_id
         LEFT JOIN teacher_assignments ta ON ta.id = te.teacher_assignment_id
         LEFT JOIN subjects sub ON sub.id = ta.subject_id
         WHERE ar.student_id = $1
         ORDER BY sess.attendance_date DESC, sess.period_number ASC`,
        [stu.id]
      );
      const total = recRes.rows.length;
      const present = recRes.rows.filter((r) => r.status === 'PRESENT' || r.status === 'OD').length;
      const absentRecords = recRes.rows.filter((r) => r.status === 'ABSENT');
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      results.push({
        id: stu.id,
        fullName: stu.full_name,
        admissionNumber: stu.admission_number,
        rollNumber: stu.roll_number,
        sectionName: stu.section_name || '—',
        totalClasses: total,
        presentCount: present,
        absentCount: absentRecords.length,
        percentage,
        absentHistory: absentRecords.map((r) => ({
          date: r.attendance_date,
          periodNumber: r.period_number,
          subjectName: r.subject_name || 'General',
          status: r.status,
        })),
      });
    }

    return res.json({ success: true, students: results });
  } catch (err) {
    next(err);
  }
}

async function exportStudentAttendanceExcel(req, res, next) {
  try {
    const { studentId } = req.query;
    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    const stuRes = await req.db.query(
      `SELECT s.id, s.full_name, s.admission_number, se.roll_number, sec.section_name
       FROM students s
       LEFT JOIN student_enrollments se ON se.student_id = s.id AND se.status = 'ACTIVE'
       LEFT JOIN sections sec ON sec.id = se.section_id
       WHERE s.id = $1
       LIMIT 1`,
      [studentId]
    );
    if (!stuRes.rows.length) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    const stu = stuRes.rows[0];

    const recRes = await req.db.query(
      `SELECT sess.attendance_date, sess.period_number, ar.status, sub.subject_name
       FROM attendance_records ar
       JOIN attendance_sessions sess ON sess.id = ar.session_id
       LEFT JOIN timetable_entries te ON te.id = sess.timetable_entry_id
       LEFT JOIN teacher_assignments ta ON ta.id = te.teacher_assignment_id
       LEFT JOIN subjects sub ON sub.id = ta.subject_id
       WHERE ar.student_id = $1
       ORDER BY sess.attendance_date DESC, sess.period_number ASC`,
      [stu.id]
    );

    const total = recRes.rows.length;
    const present = recRes.rows.filter((r) => r.status === 'PRESENT' || r.status === 'OD').length;
    const absentRecords = recRes.rows.filter((r) => r.status === 'ABSENT');
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    const ExcelJS = require('exceljs');
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Absent History');

    ws.addRow(['Student Name', stu.full_name]);
    ws.addRow(['Register No', stu.admission_number]);
    ws.addRow(['Section', stu.section_name || '—']);
    ws.addRow(['Attendance %', `${percentage}% (${present}/${total})`]);
    ws.addRow(['Total Absences', absentRecords.length]);
    ws.addRow([]);
    ws.addRow(['S.No', 'Date', 'Period', 'Subject', 'Status']);

    absentRecords.forEach((ab, idx) => {
      ws.addRow([
        idx + 1,
        String(ab.attendance_date).slice(0, 10),
        `Period ${ab.period_number}`,
        ab.subject_name || 'General',
        ab.status,
      ]);
    });

    ws.columns = [
      { width: 8 },
      { width: 16 },
      { width: 14 },
      { width: 32 },
      { width: 12 },
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const safeReg = String(stu.admission_number || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeReg}_absent_history.xlsx"`
    );
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudentReport,
  getAttendanceReport,
  getFeeReport,
  getAttendanceAnalytics,
  exportAttendanceExcel,
  getStudentAttendanceSearch,
  exportStudentAttendanceExcel,
};
