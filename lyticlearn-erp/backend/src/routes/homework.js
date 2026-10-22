const express = require('express');
const {
  getHomework,
  getHomeworkById,
  createHomework,
  deleteHomework,
} = require('../controllers/homeworkController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getHomework);
router.get('/:id', getHomeworkById);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), createHomework);
router.delete('/:id', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), deleteHomework);

module.exports = router;
