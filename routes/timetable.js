// routes/timetable.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/timetableController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/:classId', verifyToken, ctrl.getTimetable);
router.post('/', verifyToken, requireRole('admin'), ctrl.saveSlot);

module.exports = router;
