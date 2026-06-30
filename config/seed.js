// config/seed.js
// Populates the database with sample data matching the website's ERP demo
// Run with: npm run seed

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./db');

async function seed() {
  try {
    console.log('🌱 Seeding database...');

    const defaultPasswordHash = await bcrypt.hash('Stellar@123', 10);

    // 1. Create Admin user
    const [adminResult] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'admin', ?)`,
      ['Dr. Asha Mehta', 'admin@stellar.in', defaultPasswordHash, '+919876543210']
    );
    console.log('✅ Admin user created (email: admin@stellar.in, password: Stellar@123)');

    // 2. Create a sample Teacher user + teacher record
    const [teacherUserResult] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'teacher', ?)`,
      ['Ms. Priya Sharma', 'priya.sharma@stellar.in', defaultPasswordHash, '+919876500001']
    );
    const [teacherResult] = await pool.query(
      `INSERT INTO teachers (user_id, teacher_code, subject_specialization, experience_years, joining_date)
       VALUES (?, 'T-001', 'Physics', 12, '2013-06-01')`,
      [teacherUserResult.insertId]
    );
    console.log('✅ Teacher created (email: priya.sharma@stellar.in, password: Stellar@123)');

    // 3. Create a Class
    const [classResult] = await pool.query(
      `INSERT INTO classes (class_name, section, stream, class_teacher_id, academic_year)
       VALUES ('Class 10', 'A', 'none', ?, '2025-26')`,
      [teacherResult.insertId]
    );
    const classId = classResult.insertId;
    console.log('✅ Class 10-A created');

    // 4. Create subjects
    const subjects = ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies'];
    const subjectIds = [];
    for (const sub of subjects) {
      const [r] = await pool.query(
        `INSERT INTO subjects (subject_name, subject_code) VALUES (?, ?)`,
        [sub, sub.substring(0, 3).toUpperCase()]
      );
      subjectIds.push(r.insertId);
    }
    console.log('✅ Subjects created');

    // 5. Create a sample student + parent
    const [studentResult] = await pool.query(
      `INSERT INTO students (admission_no, name, dob, gender, class_id, roll_no, admission_date)
       VALUES ('SA-2024-001', 'Aarav Sharma', '2010-05-15', 'male', ?, 1, '2024-04-01')`,
      [classId]
    );
    const studentId = studentResult.insertId;

    const [parentUserResult] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'parent', ?)`,
      ['Mr. Suresh Sharma', 'suresh.sharma@gmail.com', defaultPasswordHash, '+919876512345']
    );
    const [parentResult] = await pool.query(
      `INSERT INTO parents (user_id, occupation) VALUES (?, 'Business')`,
      [parentUserResult.insertId]
    );
    await pool.query(
      `INSERT INTO student_parent (student_id, parent_id, relation, is_primary_contact)
       VALUES (?, ?, 'father', TRUE)`,
      [studentId, parentResult.insertId]
    );
    console.log('✅ Student + Parent created (parent login: suresh.sharma@gmail.com, password: Stellar@123)');

    // 6. Create fee heads + invoice
    const [feeHeadResult] = await pool.query(
      `INSERT INTO fee_heads (head_name) VALUES ('Tuition Fee')`
    );
    await pool.query(
      `INSERT INTO fee_invoices (student_id, fee_head_id, amount_due, due_date, billing_period, status)
       VALUES (?, ?, 7500, CURDATE(), DATE_FORMAT(CURDATE(), '%B %Y'), 'pending')`,
      [studentId, feeHeadResult.insertId]
    );
    console.log('✅ Sample fee invoice created');

    // 7. Create a sample exam
    const [examResult] = await pool.query(
      `INSERT INTO exams (exam_name, academic_year, start_date, end_date)
       VALUES ('Half-Yearly 2025', '2025-26', '2025-07-08', '2025-07-18')`
    );
    console.log('✅ Exam created');

    // 8. Sample notice
    await pool.query(
      `INSERT INTO notices (title, content, category, target_audience, posted_by)
       VALUES (?, ?, 'urgent', 'all', ?)`,
      [
        'Half-Yearly Examination Schedule Released',
        'The half-yearly examinations for classes 6 to 12 will be held from July 8 to July 18, 2025.',
        adminResult.insertId
      ]
    );
    console.log('✅ Sample notice created');

    console.log('\n🎉 Seeding complete!\n');
    console.log('===== LOGIN CREDENTIALS =====');
    console.log('Admin   : admin@stellar.in / Stellar@123');
    console.log('Teacher : priya.sharma@stellar.in / Stellar@123');
    console.log('Parent  : suresh.sharma@gmail.com / Stellar@123');
    console.log('==============================\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seed();
