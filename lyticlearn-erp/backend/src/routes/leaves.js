const express = require('express');
const {
  getLeaveRequests,
  submitLeaveRequest,
  reviewLeaveRequest,
} = require('../controllers/leaveController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getLeaveRequests);
router.post('/', authorize(['PARENT', 'SCHOOL_ADMIN', 'PRINCIPAL', 'STUDENT']), submitLeaveRequest);
router.put('/:id/status', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']), reviewLeaveRequest);

module.exports = router;
