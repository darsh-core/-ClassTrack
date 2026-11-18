const express = require('express');
const {
  getTeachers,
  getTeacherById,
  getMyTeacherProfile,
  createTeacher,
  getAssignments,
  createAssignment,
  deleteAssignment,
} = require('../controllers/teacherController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getTeachers);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createTeacher);

router.get('/my-profile', getMyTeacherProfile);
router.get('/assignments', getAssignments);
router.post('/assignments', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createAssignment);
router.delete('/assignments/:id', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), deleteAssignment);

router.get('/:id', getTeacherById);

module.exports = router;
