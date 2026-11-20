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
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/my-attendance', getMyAttendance);
router.get('/sessions', getSessions);
router.get('/sessions/:id', getSessionDetails);
router.post('/sessions', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), markAttendance);
router.get('/sms-dispatches', getSmsDispatches);
router.post('/dispatch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), dispatchSms);
router.post('/dispatch-batch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), dispatchBatchSms);
router.get('/summary', getAttendanceSummary);

module.exports = router;
