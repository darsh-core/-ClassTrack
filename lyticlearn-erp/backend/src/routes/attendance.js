const express = require('express');
const {
  getSessions,
  getSessionDetails,
  markAttendance,
  getAttendanceSummary,
  getMyAttendance,
  dispatchSms,
  dispatchBatchSms,
  getSmsDispatches,
  exportAttendanceCSV,
  getScheduledSlots,
  updateSessionStatus,
  getAttendanceAuditLogs,
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

// Direct / Public 1-Click Attendance CSV Export
router.get('/reports/export-csv', async (req, res, next) => {
  try {
    if (!req.db) {
      const { getInstituteContext } = require('../services/instituteDatabaseService');
      const skctInstituteId = 'ede7947e-2573-4164-a2d7-03dbf64be38d';
      const ctx = await getInstituteContext(skctInstituteId);
      req.db = ctx.pool;
    }
    return exportAttendanceCSV(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.use(authenticate, enforceTenantIsolation);

router.get('/my-attendance', getMyAttendance);
router.get('/scheduled-slots', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), getScheduledSlots);
router.get('/sessions', getSessions);
router.get('/sessions/:id', getSessionDetails);
router.post('/sessions', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), markAttendance);
router.patch('/sessions/:id/status', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), updateSessionStatus);
router.get('/audit-logs', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']), getAttendanceAuditLogs);
router.get('/sms-dispatches', getSmsDispatches);
router.post('/dispatch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), dispatchSms);
router.post('/dispatch-batch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), dispatchBatchSms);
router.get('/summary', getAttendanceSummary);

module.exports = router;
