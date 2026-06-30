# Stellar Academy ERP — Backend

Node.js + Express + MySQL backend for the Stellar Academy ERP system.

## 📁 Project Structure
```
stellar-erp-backend/
├── config/
│   ├── db.js          # MySQL connection pool
│   ├── schema.sql      # Full database schema (14 tables)
│   ├── migrate.js      # Creates database + tables
│   └── seed.js         # Inserts sample/demo data
├── controllers/        # Business logic for each module
├── routes/             # API route definitions
├── middleware/
│   └── auth.js         # JWT verification + role-based access
├── server.js           # Main entry point
├── .env.example        # Environment variable template
└── package.json
```

## 🚀 Local Setup (Step by Step)

### 1. Install MySQL
If not already installed:
- **Windows/Mac**: Download from https://dev.mysql.com/downloads/installer/
- **Linux**: `sudo apt install mysql-server`

### 2. Create a MySQL user (recommended over using root)
```sql
mysql -u root -p
CREATE USER 'stellar_admin'@'localhost' IDENTIFIED BY 'YourStrongPassword123!';
GRANT ALL PRIVILEGES ON stellar_erp.* TO 'stellar_admin'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 3. Install Node dependencies
```bash
cd stellar-erp-backend
npm install
```

### 4. Configure environment variables
```bash
cp .env.example .env
```
Then edit `.env` and fill in:
- `DB_USER`, `DB_PASSWORD` — the MySQL user you created
- `JWT_SECRET` — generate one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `FRONTEND_URL` — your website's domain (for production)

### 5. Create database tables
```bash
npm run migrate
```
This runs `config/schema.sql` and creates all 14 tables.

### 6. Load sample/demo data
```bash
npm run seed
```
This creates demo Admin, Teacher, Parent accounts + sample student, class, fees, exam, notice.

Login credentials after seeding:
| Role    | Email                        | Password     |
|---------|------------------------------|---------------|
| Admin   | admin@stellar.in             | Stellar@123   |
| Teacher | priya.sharma@stellar.in      | Stellar@123   |
| Parent  | suresh.sharma@gmail.com      | Stellar@123   |

**⚠️ Change these passwords immediately in production!**

### 7. Start the server
```bash
npm run dev      # development (auto-restart on changes)
# OR
npm start        # production
```

Server runs at `http://localhost:5000`. Test it:
```bash
curl http://localhost:5000/api/health
```

## 🔑 API Overview

All routes are prefixed with `/api`. Protected routes need a header:
`Authorization: Bearer <jwt_token>`

| Module       | Endpoint                          | Method | Access          |
|--------------|------------------------------------|--------|------------------|
| Auth         | `/auth/login`                      | POST   | Public           |
| Auth         | `/auth/me`                         | GET    | Logged-in user   |
| Students     | `/students`                        | GET    | Logged-in user   |
| Students     | `/students`                        | POST   | Admin            |
| Attendance   | `/attendance/mark`                 | POST   | Admin/Teacher    |
| Attendance   | `/attendance/summary/:studentId`   | GET    | Logged-in user   |
| Marks        | `/marks`                           | POST   | Admin/Teacher    |
| Fees         | `/fees/invoices`                   | GET    | Logged-in user   |
| Fees         | `/fees/collect`                    | POST   | Admin            |
| Notices      | `/notices`                         | GET    | Logged-in user   |
| Timetable    | `/timetable/:classId`              | GET    | Logged-in user   |
| Assignments  | `/assignments`                     | GET/POST | Various        |
| Enquiries    | `/enquiries`                       | POST   | **Public** (website contact form) |

### Example: Login request
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@stellar.in","password":"Stellar@123"}'
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGc...",
  "user": { "id": 1, "name": "Dr. Asha Mehta", "email": "admin@stellar.in", "role": "admin" }
}
```

## 🌐 Connecting Your Website to This Backend

Your website's contact form should POST to `/api/enquiries` (no login needed):
```javascript
fetch('https://your-backend-url.com/api/enquiries', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    parent_name: 'Rahul Sharma',
    phone: '9876543210',
    email: 'rahul@email.com',
    student_name: 'Aryan Sharma',
    applying_for_class: 'Class 6',
    message: 'Interested in admission'
  })
});
```

The ERP login form should POST to `/api/auth/login`, store the returned `token`, then send it as a Bearer token on every subsequent API call.

## ☁️ Deploying to a Live Server

### Option A: Railway / Render (easiest, free tier available)
1. Push this folder to a GitHub repo
2. Create a new project on Railway.app or Render.com
3. Add a MySQL database addon (or use their managed MySQL)
4. Set environment variables in their dashboard (same as `.env`)
5. Deploy — they auto-detect Node.js and run `npm start`
6. Run `npm run migrate` and `npm run seed` via their console/shell feature

### Option B: VPS (DigitalOcean, AWS EC2, Hostinger VPS)
1. SSH into your server
2. Install Node.js 18+, MySQL, and PM2 (`npm install -g pm2`)
3. Clone your code, run `npm install`
4. Set up `.env` with production values
5. Run `npm run migrate && npm run seed`
6. Start with PM2: `pm2 start server.js --name stellar-erp`
7. Set up Nginx as a reverse proxy + SSL (via Certbot/Let's Encrypt)

### Important production checklist:
- [ ] Change all default seeded passwords
- [ ] Set a strong, random `JWT_SECRET`
- [ ] Set `FRONTEND_URL` to your actual domain (not `*`)
- [ ] Enable MySQL backups (daily recommended)
- [ ] Use HTTPS (SSL certificate) — never run production over plain HTTP
- [ ] Set `NODE_ENV=production`

## 🛠️ Adding More Sample Data

The seed script only creates 1 student/teacher/class for demo purposes. To populate more (matching the dashboard's "2,418 students" type numbers), write additional INSERT statements in `config/seed.js` or build an admin "bulk import" CSV feature later.
