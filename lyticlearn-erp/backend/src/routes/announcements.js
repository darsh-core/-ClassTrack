const express = require('express');
const {
  getAnnouncements,
  createAnnouncement,
  getNotifications,
  markNotificationAsRead,
} = require('../controllers/announcementController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getAnnouncements);
router.post('/', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']), createAnnouncement);

router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationAsRead);

module.exports = router;
