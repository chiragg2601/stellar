// controllers/marksController.js
const { pool } = require('../config/db');

// GET /api/marks?class_id=&exam_id=&student_id=
async function getMarks(req, res) {
  try {
    const { class_id, exam_id, student_id } = req.query;
    let query = `
      SELECT m.*, s.name AS student_name, s.admission_no, sub.subject_name, e.exam_name
      FROM marks m
      JOIN students s ON m.student_id = s.id
      JOIN subjects sub ON m.subject_id = sub.id
      JOIN exams e ON m.exam_id = e.id
      WHERE 1=1
    `;
    const params = [];

    if (class_id) { query += ' AND s.class_id = ?'; params.push(class_id); }
    if (exam_id) { query += ' AND m.exam_id = ?'; params.push(exam_id); }
    if (student_id) { query += ' AND m.student_id = ?'; params.push(student_id); }

    query += ' ORDER BY s.name, sub.subject_name';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetMarks error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// POST /api/marks  (enter/update marks)
// body: { student_id, exam_id, subject_id, marks_obtained, max_marks }
async function saveMarks(req, res) {
  try {
    const { student_id, exam_id, subject_id, marks_obtained, max_marks = 100 } = req.body;

    if (!student_id || !exam_id || !subject_id || marks_obtained === undefined) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const pct = (marks_obtained / max_marks) * 100;
    let grade = 'F';
    if (pct >= 90) grade = 'A+';
    else if (pct >= 80) grade = 'A';
    else if (pct >= 70) grade = 'B+';
    else if (pct >= 60) grade = 'B';
    else if (pct >= 40) grade = 'C';

    await pool.query(
      `INSERT INTO marks (student_id, exam_id, subject_id, marks_obtained, max_marks, grade, entered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), grade = VALUES(grade)`,
      [student_id, exam_id, subject_id, marks_obtained, max_marks, grade, req.user.id]
    );

    res.json({ success: true, message: 'Marks saved', grade });
  } catch (err) {
    console.error('SaveMarks error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/marks/report/:studentId/:examId  (report card)
async function getReportCard(req, res) {
  try {
    const { studentId, examId } = req.params;
    const [rows] = await pool.query(
      `SELECT sub.subject_name, m.marks_obtained, m.max_marks, m.grade
       FROM marks m
       JOIN subjects sub ON m.subject_id = sub.id
       WHERE m.student_id = ? AND m.exam_id = ?`,
      [studentId, examId]
    );

    const totalObtained = rows.reduce((sum, r) => sum + Number(r.marks_obtained), 0);
    const totalMax = rows.reduce((sum, r) => sum + Number(r.max_marks), 0);
    const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : 0;

    res.json({
      success: true,
      data: { subjects: rows, total_obtained: totalObtained, total_max: totalMax, percentage }
    });
  } catch (err) {
    console.error('GetReportCard error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getMarks, saveMarks, getReportCard };
