const express = require('express');
const {
  getExams,
  createExam,
  updateExamStatus,
  getExamSubjects,
  addExamSubject,
  getSubjectMarks,
  recordMarks,
  getStudentReportCard,
  getMyResults,
  getClassResults,
  triggerSeatingAllocation,
  getSeatingAllocationsHandler,
  getExamHallsHandler,
  getStudentHallTicketHandler,
  downloadStudentHallTicketPDF,
  getMyHallTicketHandler,
  downloadMyHallTicketPDF,
  downloadMyTimetablePDF,
  downloadStudentTimetablePDF,
  downloadSeatingChartPDF,
} = require('../controllers/examController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

// Results & Individual Student Services
router.get('/my-results', getMyResults);
router.get('/class-results', getClassResults);
router.get('/my-hallticket', getMyHallTicketHandler);
router.get('/my-hallticket/pdf', downloadMyHallTicketPDF);
router.get('/my-timetable/pdf', downloadMyTimetablePDF);

// Hall Ticket & Seating Infrastructure
router.get('/halls', getExamHallsHandler);
router.get('/halltickets/:studentId', getStudentHallTicketHandler);
router.get('/halltickets/:studentId/pdf', downloadStudentHallTicketPDF);
router.get('/:examId/timetable/:studentId/pdf', downloadStudentTimetablePDF);

router.get('/', getExams);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createExam);
router.put('/:id/status', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), updateExamStatus);

router.get('/:examId/subjects', getExamSubjects);
router.post('/:examId/subjects', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), addExamSubject);

// Seating Allocation & Door Charts
router.post('/:examId/allocate-seating', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), triggerSeatingAllocation);
router.get('/:examId/seating-allocations', getSeatingAllocationsHandler);
router.get('/:examId/seating-charts/:hallId/pdf', downloadSeatingChartPDF);

router.get('/subjects/:examSubjectId/marks', getSubjectMarks);
router.post('/subjects/:examSubjectId/marks', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), recordMarks);

router.get('/students/:studentId/report-card', getStudentReportCard);

module.exports = router;
