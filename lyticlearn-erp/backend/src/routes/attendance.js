const express = require('express');
const {
  getSessions,
  getSessionDetails,
  markAttendance,
  getAttendanceSummary,
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/sessions', getSessions);
router.get('/sessions/:id', getSessionDetails);
router.post('/sessions', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), markAttendance);
router.get('/summary', getAttendanceSummary);

module.exports = router;
