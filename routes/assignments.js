// routes/assignments.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/assignmentController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getAssignments);
router.post('/', verifyToken, requireRole('teacher'), ctrl.createAssignment);

module.exports = router;
