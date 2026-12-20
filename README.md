# SmartCampus – College ERP Management System

Full-stack MERN College ERP Management System implementing the approved SmartCampus MVP architecture with three role-based portals (**Admin**, **Faculty**, **Student**).

## Visual Identity
- Primary Burgundy: `#8F1838`
- Background: `#FFFFFF` / Dark mode supported
- Secondary Surface: `#F4F4F6`
- Minimal Gold Accent: `#C9A227`
- Typography: `Inter`

## Key Features & Business Rules
- **Independent Admin Account:** `npm run seed:admin` creates only a `User` with `role: 'admin'` (no Faculty profile).
- **Atomic Account Provisioning:** Admin creates Student and Faculty accounts along with their linked `User` login records (using MongoDB transactions when a replica set is available, with automatic rollback compensation on standalone instances).
- **Single-Faculty Assignment Rule:** Unique index on `(subjectId, classGroup, section, academicYear)` ensures one faculty member per subject & class group.
- **Session-wise Attendance & 48h Edit Guard:**
  - Stores proper UTC `sessionDateTime` + session slot (`FN`/`AN`).
  - Unique compound index prevents duplicate submissions (`409 DUPLICATE_ATTENDANCE`).
  - Only the original marking faculty (`markedBy`) can edit, strictly within `sessionDateTime + 48 hours` computed on the server (`403 ATTENDANCE_EDIT_WINDOW_CLOSED`).
  - Student attendance % excludes `leave` from the denominator: `present / (present + absent + late) * 100`.
- **Scoped Announcements:** Audience targeting by `all`, `department`, or `classGroup`.
- **Truly Anonymous Feedback:** `Feedback` collection contains zero identity fields (`studentId`, `userId`, `email`, `ip` are structurally absent). Rate-limited in-memory (`5 req/min`).

## Setup & Run Instructions

### 1. Backend (`server/`)
```bash
cd SmartCampus/server
npm install
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, and optional ADMIN_* values
```

Seed the independent Admin account (idempotent):
```bash
npm run seed:admin
```

Or seed a complete demo dataset (Admin + Departments + Subjects + Faculty + Students + Assignments + Sample Attendance + Announcements + Feedback):
```bash
npm run seed:demo
```

Start the API server:
```bash
npm run dev
```

API runs at `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend (`client/`)
```bash
cd SmartCampus/client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

### Demo Credentials (after `npm run seed:demo`)
| Role | Email | Password |
|---|---|---|
| Admin | `admin@smartcampus.edu` | `Admin@12345` |
| Faculty | `ananya@smartcampus.edu` | `Faculty@123` |
| Student | `aarav@smartcampus.edu` | `Student@123` |

## API Endpoints Overview
- **Auth:** `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password`
- **Dashboard:** `GET /api/dashboard` (role-scoped)
- **Admin CRUD:**
  - `/api/admin/departments` (`GET`, `POST`, `GET/:id`, `PATCH/:id`, `DELETE/:id`)
  - `/api/admin/subjects` (`GET`, `POST`, `GET/:id`, `PATCH/:id`, `DELETE/:id`)
  - `/api/admin/students` (`GET`, `POST`, `GET/:id`, `PATCH/:id`, `DELETE/:id`)
  - `/api/admin/faculty` (`GET`, `POST`, `GET/:id`, `PATCH/:id`, `DELETE/:id`)
  - `/api/admin/subject-assignments` (`GET`, `POST`, `DELETE/:id`)
  - `/api/admin/feedback` (`GET`, `PATCH/:id`)
- **Faculty Scoped:** `GET /api/faculty/my-subjects`, `GET /api/faculty/my-classes`, `GET /api/faculty/class-students`
- **Attendance:**
  - `POST /api/attendance` (faculty bulk mark)
  - `GET /api/attendance/history` (faculty own-marked history)
  - `PATCH /api/attendance/:id` (faculty edit within 48h)
  - `GET /api/attendance/my-attendance` (student summary)
  - `GET /api/attendance/my-attendance/detail` (student session list)
  - `GET /api/attendance/report` (admin read-only monitor)
- **Announcements:** `GET /api/announcements`, `POST/PATCH/DELETE /api/announcements` (admin)
- **Feedback:** `POST /api/feedback` (student anonymous submit)
