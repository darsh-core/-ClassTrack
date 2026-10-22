const express = require('express');
const {
  getTimetable,
  createTimetableEntry,
  deleteTimetableEntry,
} = require('../controllers/timetableController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getTimetable);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createTimetableEntry);
router.delete('/:id', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), deleteTimetableEntry);

module.exports = router;
