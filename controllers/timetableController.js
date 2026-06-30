// controllers/timetableController.js
const { pool } = require('../config/db');

// GET /api/timetable/:classId
async function getTimetable(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, sub.subject_name, tch.teacher_code, u.name AS teacher_name
       FROM timetable t
       LEFT JOIN subjects sub ON t.subject_id = sub.id
       LEFT JOIN teachers tch ON t.teacher_id = tch.id
       LEFT JOIN users u ON tch.user_id = u.id
       WHERE t.class_id = ?
       ORDER BY t.day_of_week, t.period_number`,
      [req.params.classId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetTimetable error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// POST /api/timetable  (create/update a period slot)
async function saveSlot(req, res) {
  try {
    const { class_id, day_of_week, period_number, start_time, end_time, subject_id, teacher_id, is_break, break_label } = req.body;

    await pool.query(
      `INSERT INTO timetable (class_id, day_of_week, period_number, start_time, end_time, subject_id, teacher_id, is_break, break_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE start_time=VALUES(start_time), end_time=VALUES(end_time),
         subject_id=VALUES(subject_id), teacher_id=VALUES(teacher_id),
         is_break=VALUES(is_break), break_label=VALUES(break_label)`,
      [class_id, day_of_week, period_number, start_time, end_time, subject_id, teacher_id, is_break || false, break_label]
    );

    res.json({ success: true, message: 'Timetable slot saved' });
  } catch (err) {
    console.error('SaveSlot error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getTimetable, saveSlot };
