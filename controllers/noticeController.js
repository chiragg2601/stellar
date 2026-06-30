// controllers/noticeController.js
const { pool } = require('../config/db');

async function getNotices(req, res) {
  try {
    const { category, limit = 20 } = req.query;
    let query = `
      SELECT n.*, u.name AS posted_by_name
      FROM notices n
      JOIN users u ON n.posted_by = u.id
      WHERE 1=1
    `;
    const params = [];
    if (category) { query += ' AND n.category = ?'; params.push(category); }
    query += ' ORDER BY n.created_at DESC LIMIT ?';
    params.push(Number(limit));

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetNotices error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function createNotice(req, res) {
  try {
    const { title, content, category = 'general', target_audience = 'all' } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content required' });
    }
    const [result] = await pool.query(
      `INSERT INTO notices (title, content, category, target_audience, posted_by)
       VALUES (?, ?, ?, ?, ?)`,
      [title, content, category, target_audience, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Notice posted', id: result.insertId });
  } catch (err) {
    console.error('CreateNotice error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function deleteNotice(req, res) {
  try {
    await pool.query('DELETE FROM notices WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Notice deleted' });
  } catch (err) {
    console.error('DeleteNotice error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getNotices, createNotice, deleteNotice };
