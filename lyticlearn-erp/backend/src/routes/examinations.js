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

// ==========================================
// PUBLIC / DIRECT HALL TICKET PDF STREAMING
// Accessible directly in browser without Authorization headers
// ==========================================
router.get('/halltickets', async (req, res, next) => {
  try {
    const studentIdOrReg = req.query.studentId || req.query.regNo || req.query.admissionNumber;

    // Resolve tenant database context (SKCT)
    const { getInstituteContext } = require('../services/instituteDatabaseService');
    const skctInstituteId = 'ede7947e-2573-4164-a2d7-03dbf64be38d';
    const ctx = await getInstituteContext(skctInstituteId);
    req.db = ctx.pool;

    let targetStudentId = studentIdOrReg;
    if (!targetStudentId) {
      const firstS = await req.db.query("SELECT id, admission_number FROM students WHERE admission_number LIKE '%TUIT%' ORDER BY admission_number ASC LIMIT 1");
      targetStudentId = firstS.rows[0]?.admission_number || firstS.rows[0]?.id;
    }

    if (!targetStudentId) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    req.params.studentId = targetStudentId;
    return downloadStudentHallTicketPDF(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.get('/halltickets/:studentId/pdf', async (req, res, next) => {
  try {
    if (!req.db) {
      const { getInstituteContext } = require('../services/instituteDatabaseService');
      const skctInstituteId = 'ede7947e-2573-4164-a2d7-03dbf64be38d';
      const ctx = await getInstituteContext(skctInstituteId);
      req.db = ctx.pool;
    }
    return downloadStudentHallTicketPDF(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Public Direct Door Seating Chart Routes
router.get('/seating-charts', async (req, res, next) => {
  try {
    const hallId = req.query.hallId || req.query.hall || 'IT-LH-02';
    const { getInstituteContext } = require('../services/instituteDatabaseService');
    const skctInstituteId = 'ede7947e-2573-4164-a2d7-03dbf64be38d';
    const ctx = await getInstituteContext(skctInstituteId);
    req.db = ctx.pool;

    req.params.hallId = hallId;
    return downloadSeatingChartPDF(req, res, next);
  } catch (err) {
    next(err);
  }
});

router.get('/seating-charts/:hallId/pdf', async (req, res, next) => {
  try {
    const { getInstituteContext } = require('../services/instituteDatabaseService');
    const skctInstituteId = 'ede7947e-2573-4164-a2d7-03dbf64be38d';
    const ctx = await getInstituteContext(skctInstituteId);
    req.db = ctx.pool;

    return downloadSeatingChartPDF(req, res, next);
  } catch (err) {
    next(err);
  }
});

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
