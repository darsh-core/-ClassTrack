const express = require('express');
const {
  getFeeStructures,
  createFeeStructure,
  getInvoices,
  getInvoiceById,
  createInvoice,
  recordPayment,
  getFeeSummary,
} = require('../controllers/feeController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const { enforceTenantIsolation } = require('../middleware/tenantIsolation');

const router = express.Router();

router.use(authenticate, enforceTenantIsolation);

router.get('/structures', getFeeStructures);
router.post('/structures', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT']), createFeeStructure);

router.get('/invoices', getInvoices);
router.get('/invoices/:id', getInvoiceById);
router.post('/invoices', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT']), createInvoice);

router.post('/payments', authorize(['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'STUDENT', 'PARENT']), recordPayment);
router.get('/summary', getFeeSummary);

module.exports = router;
