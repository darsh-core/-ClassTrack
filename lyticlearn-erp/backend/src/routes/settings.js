const express = require('express');
const { getSettings, updateSetting } = require('../controllers/settingsController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/', getSettings);
router.put('/:key', authorize(['SCHOOL_ADMIN', 'PRINCIPAL']), updateSetting);

module.exports = router;
