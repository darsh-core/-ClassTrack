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

module.exports = {
  getStudentReport,
  getAttendanceReport,
  getFeeReport,
  getAttendanceAnalytics,
  exportAttendanceExcel,
};
