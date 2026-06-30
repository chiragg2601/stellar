// routes/marks.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/marksController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getMarks);
router.post('/', verifyToken, requireRole('admin', 'teacher'), ctrl.saveMarks);
router.get('/report/:studentId/:examId', verifyToken, ctrl.getReportCard);

module.exports = router;
