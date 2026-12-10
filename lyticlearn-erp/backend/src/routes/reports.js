const express = require('express');
const {
  getStudentReport,
  getAttendanceReport,
  getFeeReport,
  getAttendanceAnalytics,
  exportAttendanceExcel,
  getStudentAttendanceSearch,
  exportStudentAttendanceExcel,
} = require('../controllers/reportController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/students', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'ACCOUNTANT', 'STUDENT']), getStudentReport);
router.get('/attendance', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'STUDENT']), getAttendanceReport);
router.get('/attendance/analytics', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'STUDENT', 'PARENT']), getAttendanceAnalytics);
router.get('/attendance/export-excel', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'STUDENT', 'PARENT']), exportAttendanceExcel);
router.get('/student-attendance', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'STUDENT', 'PARENT']), getStudentAttendanceSearch);
router.get('/student-attendance/export-excel', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'TEACHER', 'STUDENT', 'PARENT']), exportStudentAttendanceExcel);
router.get('/fees', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD', 'ACCOUNTANT', 'STUDENT']), getFeeReport);

module.exports = router;
