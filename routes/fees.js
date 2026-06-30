// routes/fees.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/feeController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/invoices', verifyToken, ctrl.getInvoices);
router.get('/summary', verifyToken, requireRole('admin'), ctrl.getFeeSummary);
router.post('/collect', verifyToken, requireRole('admin'), ctrl.collectPayment);
router.get('/receipt/:receiptNo', verifyToken, ctrl.getReceipt);

module.exports = router;
