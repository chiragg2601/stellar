// controllers/enquiryController.js
const { pool } = require('../config/db');

// POST /api/enquiries  (PUBLIC - from website contact form, no auth needed)
async function createEnquiry(req, res) {
  try {
    const { parent_name, phone, email, student_name, applying_for_class, message } = req.body;

    if (!parent_name || !phone || !student_name || !applying_for_class) {
      return res.status(400).json({ success: false, message: 'Please fill all required fields' });
    }

    await pool.query(
      `INSERT INTO admission_enquiries (parent_name, phone, email, student_name, applying_for_class, message)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [parent_name, phone, email, student_name, applying_for_class, message]
    );

    res.status(201).json({ success: true, message: 'Enquiry submitted successfully. We will contact you soon!' });
  } catch (err) {
    console.error('CreateEnquiry error:', err);
    res.status(500).json({ success: false, message: 'Server error submitting enquiry' });
  }
}

// GET /api/enquiries  (Admin only - view all enquiries)
async function getEnquiries(req, res) {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM admission_enquiries WHERE 1=1';
    const params = [];
    if (status) { query += ' AND status = ?'; params.push(status); }
    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetEnquiries error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/enquiries/:id/status
async function updateEnquiryStatus(req, res) {
  try {
    const { status } = req.body;
    await pool.query('UPDATE admission_enquiries SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    console.error('UpdateEnquiryStatus error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { createEnquiry, getEnquiries, updateEnquiryStatus };
