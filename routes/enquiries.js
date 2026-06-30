// routes/enquiries.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/enquiryController');
const { verifyToken, requireRole } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

// Public form submission - rate limited to prevent spam
const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { success: false, message: 'Too many submissions. Please try again later.' }
});

router.post('/', formLimiter, ctrl.createEnquiry);              // PUBLIC - website contact form
router.get('/', verifyToken, requireRole('admin'), ctrl.getEnquiries);
router.put('/:id/status', verifyToken, requireRole('admin'), ctrl.updateEnquiryStatus);

module.exports = router;
