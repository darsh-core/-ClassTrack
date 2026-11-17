const express = require('express');
const {
  getStudents,
  getStudentById,
  getMyProfile,
  createStudent,
  updateStudent,
} = require('../controllers/studentController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/profile/me', getMyProfile);
router.get('/', getStudents);
router.get('/:id', getStudentById);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createStudent);
router.put('/:id', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), updateStudent);

module.exports = router;
