// routes/attendance.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/attendanceController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getAttendance);
router.post('/mark', verifyToken, requireRole('admin', 'teacher'), ctrl.markAttendance);
router.get('/summary/:studentId', verifyToken, ctrl.getStudentSummary);

module.exports = router;
