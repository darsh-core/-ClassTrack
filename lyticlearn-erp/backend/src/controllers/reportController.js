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

module.exports = {
  getStudentReport,
  getAttendanceReport,
  getFeeReport,
};
