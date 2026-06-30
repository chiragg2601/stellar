// controllers/assignmentController.js
const { pool } = require('../config/db');

async function getAssignments(req, res) {
  try {
    const { class_id, student_id } = req.query;

    if (student_id) {
      // Return assignments with this student's submission status
      const [rows] = await pool.query(
        `SELECT a.*, sub.subject_name, u.name AS teacher_name,
                COALESCE(asub.status, 'pending') AS my_status
         FROM assignments a
         JOIN subjects sub ON a.subject_id = sub.id
         JOIN teachers t ON a.teacher_id = t.id
         JOIN users u ON t.user_id = u.id
         JOIN students s ON s.class_id = a.class_id
         LEFT JOIN assignment_submissions asub ON asub.assignment_id = a.id AND asub.student_id = ?
         WHERE s.id = ?
         ORDER BY a.due_date DESC`,
        [student_id, student_id]
      );
      return res.json({ success: true, data: rows });
    }

    let query = `
      SELECT a.*, sub.subject_name, u.name AS teacher_name, c.class_name, c.section,
             (SELECT COUNT(*) FROM students WHERE class_id = a.class_id AND status='active') AS total_students,
             (SELECT COUNT(*) FROM assignment_submissions WHERE assignment_id = a.id AND status IN ('submitted','graded')) AS submitted_count
      FROM assignments a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN teachers t ON a.teacher_id = t.id
      JOIN users u ON t.user_id = u.id
      JOIN classes c ON a.class_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (class_id) { query += ' AND a.class_id = ?'; params.push(class_id); }
    query += ' ORDER BY a.due_date DESC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetAssignments error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function createAssignment(req, res) {
  try {
    const { class_id, subject_id, title, description, due_date } = req.body;
    if (!class_id || !subject_id || !title || !due_date) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const [[teacherRow]] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    if (!teacherRow) {
      return res.status(403).json({ success: false, message: 'Only teachers can create assignments' });
    }

    const [result] = await pool.query(
      `INSERT INTO assignments (class_id, subject_id, teacher_id, title, description, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [class_id, subject_id, teacherRow.id, title, description, due_date]
    );

    res.status(201).json({ success: true, message: 'Assignment created', id: result.insertId });
  } catch (err) {
    console.error('CreateAssignment error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getAssignments, createAssignment };
