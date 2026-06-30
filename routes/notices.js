// routes/notices.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/noticeController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getNotices);
router.post('/', verifyToken, requireRole('admin', 'teacher'), ctrl.createNotice);
router.delete('/:id', verifyToken, requireRole('admin'), ctrl.deleteNotice);

module.exports = router;
