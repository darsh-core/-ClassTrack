const express = require('express');
const {
  getParents,
  getParentById,
  createParent,
  linkStudent,
} = require('../controllers/parentController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getParents);
router.get('/:id', getParentById);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), createParent);
router.post('/:id/students', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), linkStudent);

module.exports = router;
