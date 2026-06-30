// controllers/attendanceController.js
const { pool } = require('../config/db');

// GET /api/attendance?class_id=&month=&student_id=
async function getAttendance(req, res) {
  try {
    const { class_id, student_id, month, date } = req.query;
    let query = `SELECT a.*, s.name AS student_name, s.admission_no
                 FROM attendance a
                 JOIN students s ON a.student_id = s.id
                 WHERE 1=1`;
    const params = [];

    if (class_id) { query += ' AND a.class_id = ?'; params.push(class_id); }
    if (student_id) { query += ' AND a.student_id = ?'; params.push(student_id); }
    if (date) { query += ' AND a.attendance_date = ?'; params.push(date); }
    if (month) { query += ' AND DATE_FORMAT(a.attendance_date, "%Y-%m") = ?'; params.push(month); }

    query += ' ORDER BY a.attendance_date DESC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetAttendance error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// POST /api/attendance/mark  (bulk mark for a class on a date)
// body: { class_id, attendance_date, records: [{ student_id, status }] }
async function markAttendance(req, res) {
  const conn = await pool.getConnection();
  try {
    const { class_id, attendance_date, records } = req.body;

    if (!class_id || !attendance_date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid attendance payload' });
    }

    await conn.beginTransaction();

    for (const rec of records) {
      await conn.query(
        `INSERT INTO attendance (student_id, class_id, attendance_date, status, marked_by)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), marked_by = VALUES(marked_by)`,
        [rec.student_id, class_id, attendance_date, rec.status, req.user.id]
      );
    }

    await conn.commit();
    res.json({ success: true, message: `Attendance marked for ${records.length} students` });
  } catch (err) {
    await conn.rollback();
    console.error('MarkAttendance error:', err);
    res.status(500).json({ success: false, message: 'Server error marking attendance' });
  } finally {
    conn.release();
  }
}

// GET /api/attendance/summary/:studentId
async function getStudentSummary(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
         COUNT(*) AS total_days,
         SUM(status = 'present') AS present_days,
         SUM(status = 'absent') AS absent_days,
         ROUND(SUM(status = 'present') / COUNT(*) * 100, 1) AS attendance_pct
       FROM attendance
       WHERE student_id = ? AND status != 'holiday'`,
      [req.params.studentId]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GetStudentSummary error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getAttendance, markAttendance, getStudentSummary };
