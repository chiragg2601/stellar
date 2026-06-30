// controllers/studentController.js
const { pool } = require('../config/db');

// GET /api/students?class_id=&search=&page=&limit=
async function getStudents(req, res) {
  try {
    const { class_id, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT s.id, s.admission_no, s.name, s.roll_no, s.status,
             c.class_name, c.section, c.stream,
             COALESCE(att.attendance_pct, 0) AS attendance_pct
      FROM students s
      JOIN classes c ON s.class_id = c.id
      LEFT JOIN (
        SELECT student_id,
               ROUND(SUM(status='present')/COUNT(*)*100, 1) AS attendance_pct
        FROM attendance
        WHERE attendance_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY student_id
      ) att ON att.student_id = s.id
      WHERE s.status = 'active'
    `;
    const params = [];

    if (class_id) {
      query += ' AND s.class_id = ?';
      params.push(class_id);
    }
    if (search) {
      query += ' AND (s.name LIKE ? OR s.admission_no LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY c.class_name, s.roll_no LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);

    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM students WHERE status = "active"'
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page: Number(page), limit: Number(limit), total: countResult[0].total }
    });
  } catch (err) {
    console.error('GetStudents error:', err);
    res.status(500).json({ success: false, message: 'Server error fetching students' });
  }
}

// GET /api/students/:id
async function getStudentById(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, c.class_name, c.section, c.stream
       FROM students s
       JOIN classes c ON s.class_id = c.id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GetStudentById error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// POST /api/students  (Admin only)
async function createStudent(req, res) {
  try {
    const { admission_no, name, dob, gender, class_id, roll_no, address, admission_date } = req.body;

    if (!admission_no || !name || !class_id || !admission_date) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const [result] = await pool.query(
      `INSERT INTO students (admission_no, name, dob, gender, class_id, roll_no, address, admission_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [admission_no, name, dob, gender, class_id, roll_no, address, admission_date]
    );

    res.status(201).json({ success: true, message: 'Student added', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Admission number already exists' });
    }
    console.error('CreateStudent error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/students/:id
async function updateStudent(req, res) {
  try {
    const fields = req.body;
    const allowedFields = ['name', 'dob', 'gender', 'class_id', 'roll_no', 'address', 'status', 'blood_group'];
    const updates = [];
    const values = [];

    for (const key of allowedFields) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update' });
    }

    values.push(req.params.id);
    await pool.query(`UPDATE students SET ${updates.join(', ')} WHERE id = ?`, values);

    res.json({ success: true, message: 'Student updated' });
  } catch (err) {
    console.error('UpdateStudent error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// DELETE /api/students/:id  (soft delete - sets status inactive)
async function deleteStudent(req, res) {
  try {
    await pool.query('UPDATE students SET status = "inactive" WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Student deactivated' });
  } catch (err) {
    console.error('DeleteStudent error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getStudents, getStudentById, createStudent, updateStudent, deleteStudent };
