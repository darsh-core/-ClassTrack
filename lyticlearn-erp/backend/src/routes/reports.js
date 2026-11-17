const express = require('express');
const {
  getStudentReport,
  getAttendanceReport,
  getFeeReport,
} = require('../controllers/reportController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/students', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STUDENT']), getStudentReport);
router.get('/attendance', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STUDENT']), getAttendanceReport);
router.get('/fees', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'STUDENT']), getFeeReport);

module.exports = router;
