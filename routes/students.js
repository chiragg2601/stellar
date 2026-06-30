// routes/students.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/studentController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getStudents);
router.get('/:id', verifyToken, ctrl.getStudentById);
router.post('/', verifyToken, requireRole('admin'), ctrl.createStudent);
router.put('/:id', verifyToken, requireRole('admin', 'teacher'), ctrl.updateStudent);
router.delete('/:id', verifyToken, requireRole('admin'), ctrl.deleteStudent);

module.exports = router;
