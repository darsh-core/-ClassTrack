const express = require('express');
const {
  getTimetable,
  getFacultyDatedSchedules,
  markPeriodAttendance,
  createTimetableEntry,
  deleteTimetableEntry,
} = require('../controllers/timetableController');
const {
  dispatchSms,
  dispatchBatchSms,
  getSmsDispatches,
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/sms-dispatches', getSmsDispatches);
router.get('/faculty-schedule', getFacultyDatedSchedules);
router.get('/', getTimetable);
router.post('/mark-period', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']), markPeriodAttendance);
router.post('/dispatch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']), dispatchSms);
router.post('/dispatch-batch-sms', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER']), dispatchBatchSms);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD']), createTimetableEntry);
router.delete('/:id', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD']), deleteTimetableEntry);

module.exports = router;
