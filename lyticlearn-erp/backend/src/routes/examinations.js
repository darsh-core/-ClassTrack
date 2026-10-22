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
} = require('../controllers/examController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getExams);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createExam);
router.put('/:id/status', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), updateExamStatus);

router.get('/:examId/subjects', getExamSubjects);
router.post('/:examId/subjects', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), addExamSubject);

router.get('/subjects/:examSubjectId/marks', getSubjectMarks);
router.post('/subjects/:examSubjectId/marks', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), recordMarks);

router.get('/students/:studentId/report-card', getStudentReportCard);

module.exports = router;
