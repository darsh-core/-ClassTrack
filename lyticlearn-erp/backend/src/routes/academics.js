const express = require('express');
const {
  getAcademicYears,
  createAcademicYear,
  getClasses,
  createClass,
  getSections,
  createSection,
  getSubjects,
  createSubject,
  getAcademicCalendar,
  getCalendarEvents,
} = require('../controllers/academicController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

// Academic Years
router.get('/academic-years', getAcademicYears);
router.post('/academic-years', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createAcademicYear);

// Classes
router.get('/classes', getClasses);
router.post('/classes', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createClass);

// Sections
router.get('/sections', getSections);
router.post('/sections', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createSection);

// Subjects
router.get('/subjects', getSubjects);
router.post('/subjects', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createSubject);

// Academic Calendar & Events
router.get('/calendar', getAcademicCalendar);
router.get('/calendar-events', getCalendarEvents);

module.exports = router;
