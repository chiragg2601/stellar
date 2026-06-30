// controllers/feeController.js
const { pool } = require('../config/db');

// GET /api/fees/invoices?student_id=&status=
async function getInvoices(req, res) {
  try {
    const { student_id, status, class_id } = req.query;
    let query = `
      SELECT fi.*, s.name AS student_name, s.admission_no, fh.head_name,
             c.class_name, c.section,
             DATEDIFF(CURDATE(), fi.due_date) AS days_overdue
      FROM fee_invoices fi
      JOIN students s ON fi.student_id = s.id
      JOIN fee_heads fh ON fi.fee_head_id = fh.id
      JOIN classes c ON s.class_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (student_id) { query += ' AND fi.student_id = ?'; params.push(student_id); }
    if (status) { query += ' AND fi.status = ?'; params.push(status); }
    if (class_id) { query += ' AND s.class_id = ?'; params.push(class_id); }

    query += ' ORDER BY fi.due_date ASC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GetInvoices error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/fees/summary  (dashboard KPIs)
async function getFeeSummary(req, res) {
  try {
    const [[totals]] = await pool.query(`
      SELECT
        COALESCE(SUM(amount_due), 0) AS total_collectable,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_due ELSE 0 END), 0) AS total_collected,
        COALESCE(SUM(CASE WHEN status IN ('pending','overdue') THEN amount_due ELSE 0 END), 0) AS total_pending,
        SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) AS overdue_count
      FROM fee_invoices
      WHERE billing_period = DATE_FORMAT(CURDATE(), '%B %Y')
    `);
    res.json({ success: true, data: totals });
  } catch (err) {
    console.error('GetFeeSummary error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

// POST /api/fees/collect  (record a payment, generate receipt)
// body: { invoice_id, student_id, amount_paid, payment_mode, transaction_ref }
async function collectPayment(req, res) {
  const conn = await pool.getConnection();
  try {
    const { invoice_id, student_id, amount_paid, payment_mode, transaction_ref } = req.body;

    if (!invoice_id || !student_id || !amount_paid || !payment_mode) {
      return res.status(400).json({ success: false, message: 'Missing required payment fields' });
    }

    await conn.beginTransaction();

    // Generate unique receipt number
    const receiptNo = `SA-REC-${Date.now()}`;

    await conn.query(
      `INSERT INTO fee_payments (invoice_id, student_id, amount_paid, payment_date, payment_mode, transaction_ref, receipt_no, collected_by)
       VALUES (?, ?, ?, CURDATE(), ?, ?, ?, ?)`,
      [invoice_id, student_id, amount_paid, payment_mode, transaction_ref || null, receiptNo, req.user.id]
    );

    // Check if fully paid, update invoice status
    const [[invoice]] = await conn.query('SELECT amount_due FROM fee_invoices WHERE id = ?', [invoice_id]);
    const [[paidSum]] = await conn.query(
      'SELECT COALESCE(SUM(amount_paid),0) AS total_paid FROM fee_payments WHERE invoice_id = ?',
      [invoice_id]
    );

    const newStatus = paidSum.total_paid >= invoice.amount_due ? 'paid' : 'partial';
    await conn.query('UPDATE fee_invoices SET status = ? WHERE id = ?', [newStatus, invoice_id]);

    await conn.commit();
    res.status(201).json({ success: true, message: 'Payment recorded', receipt_no: receiptNo });
  } catch (err) {
    await conn.rollback();
    console.error('CollectPayment error:', err);
    res.status(500).json({ success: false, message: 'Server error recording payment' });
  } finally {
    conn.release();
  }
}

// GET /api/fees/receipt/:receiptNo
async function getReceipt(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT fp.*, s.name AS student_name, s.admission_no, c.class_name, c.section, fh.head_name
       FROM fee_payments fp
       JOIN students s ON fp.student_id = s.id
       JOIN classes c ON s.class_id = c.id
       JOIN fee_invoices fi ON fp.invoice_id = fi.id
       JOIN fee_heads fh ON fi.fee_head_id = fh.id
       WHERE fp.receipt_no = ?`,
      [req.params.receiptNo]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Receipt not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GetReceipt error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = { getInvoices, getFeeSummary, collectPayment, getReceipt };
