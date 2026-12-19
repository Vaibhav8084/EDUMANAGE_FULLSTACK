# EduManage — Full Stack Student Management System

A production-ready **Full Stack Student Management System** built with **React.js (Vite + Tailwind CSS v4)**, **Node.js**, **Express.js**, and **MySQL** (`mysql2`). It provides full database-backed CRUD operations, server-side search, multi-criteria filtering, sorting, pagination, live SQL analytics, CSV bulk import/export, and single-service or split cloud deployment support.

---

## Key Features

### Frontend (React 19 + Vite + Tailwind CSS v4)
- **Live Analytics Dashboard:** Real-time MySQL aggregations (`/api/students/stats`) showing total students, active rate, enrollments in the last 30 days, active departments, department distribution bars, and recent registrations.
- **Full CRUD Workflows:** Slide-over registration/edit drawer with profile completion meter, instant client + server validation, duplicate ID/email conflict highlighting (`409`), full profile details modal, and safe delete confirmation dialog.
- **Server-Side Search, Filtering & Sorting:** Debounced search across student name, registration ID, email, department, course, city, and country; filter by department, status, and semester; sort by enrollment date, name, or registration ID; server-driven pagination.
- **CSV Import & Export:** Bulk import student rosters directly into MySQL (`POST /api/students/bulk`) with duplicate skipping, and export filtered or full directories to `.csv`.
- **Workspace Preferences & Dark Mode:** Light/dark theme toggle, customizable institution/registrar metadata, configurable page size, and sample dataset restore/clear controls.

### Backend & Database (Node.js + Express.js + MySQL)
- **100% MySQL Persistence:** All 15 student profile fields (personal, academic, and address details) are stored in `student_management_fullstack.students`.
- **Automatic Schema Bootstrap:** Automatically verifies and creates the database table/indexes on startup (with `schema.sql` and `npm run db:setup` also provided).
- **Security & Reliability:** Parameterized SQL queries throughout (SQL injection protection), `express-validator` request validation, `409 Conflict` duplicate guards, centralized error handling, security headers, and `AbortController`-safe search requests.
- **Unified Production Serving:** When `frontend/dist` is built (`npm run build`), Express automatically serves the React SPA alongside `/api/*` for single-command local or cloud hosting.

---

## Project Structure

```text
student-management-system/
├── package.json                  # Unified root scripts (install:all, db:setup, dev, build, start, test)
├── vercel.json                   # Vercel Services multi-service config (Vite frontend + Express backend)
├── scripts/dev.js                # Cross-platform concurrent API + Vite launcher
├── Dockerfile                    # Multi-stage production Docker image
├── render.yaml                   # Render single-service deployment blueprint
├── railway.json                  # Railway Nixpacks deployment config
├── backend/
│   ├── server.js                 # Express server, CORS, health check, static SPA serving
│   ├── config/
│   │   ├── db.js                 # mysql2 pool (supports DB_* & DATABASE_URL + SSL) & schema init
│   │   └── seedData.js           # 8 realistic sample students
│   ├── database/
│   │   └── schema.sql            # Full MySQL DDL schema
│   ├── models/
│   │   └── studentModel.js       # Parameterized SQL queries (CRUD, search, filter, sort, bulk, stats)
│   ├── controllers/
│   │   └── studentController.js  # REST request handlers
│   ├── middleware/
│   │   ├── errorMiddleware.js    # 404 & global error handler
│   │   └── validationMiddleware.js
│   ├── routes/
│   │   └── studentRoutes.js      # /api/students endpoints
│   ├── scripts/
│   │   └── initDb.js             # Explicit DB initialization & seeding script
│   └── tests/
│       └── studentApi.test.js    # Automated Node.js + MySQL integration tests
└── frontend/
    ├── index.html
    ├── vite.config.js            # Vite + Tailwind v4 + /api dev proxy
    └── src/
        ├── App.jsx
        ├── data/constants.js
        ├── utils/
        │   ├── api.js            # REST client for all backend endpoints
        │   ├── csv.js
        │   ├── storage.js        # Theme & UI preferences only
        │   └── validation.js
        └── components/           # Dashboard, StudentList, StudentTable, StudentForm, StudentDetails, Settings, etc.
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v24) and **npm**
- **MySQL Server** v8.0+

---

## Local Setup & Running

1. **Install dependencies (backend + frontend):**
   ```bash
   npm run install:all
   ```

2. **Configure environment variables:**
   Copy `backend/.env.example` to `backend/.env` and update your local MySQL credentials:
   ```env
   PORT=5000
   NODE_ENV=development
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=student_management_fullstack
   DB_CONNECTION_LIMIT=10
   DB_SSL=false
   AUTO_SEED_ON_INIT=true
   CORS_ORIGIN=http://localhost:5173
   ```

3. **Initialize MySQL schema & seed initial sample records:**
   ```bash
   npm run db:setup
   ```
   *(Or import `backend/database/schema.sql` directly via MySQL CLI / Workbench.)*

4. **Start full-stack development (Express API + Vite React):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - Health Check: `http://localhost:5000/api/health`

---

## Production Build (Single-Server Mode)

Build the React frontend and serve both the SPA and REST API from Express:

```bash
npm run build
npm start
```

Then open `http://localhost:5000`.

---

## Automated Testing & Linting

- **Run backend + MySQL integration tests** (uses an isolated `_test` database so your app data stays intact):
  ```bash
  npm test
  ```
- **Run frontend linter (`oxlint`):**
  ```bash
  npm run lint
  ```

---

## REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server uptime and live MySQL connection/latency check |
| `GET` | `/api/students` | Paginated list with `search`, `department`, `status`, `semester`, `sortBy`, `page`, `limit` |
| `GET` | `/api/students/stats` | Total, status counts, recent enrollments, department counts, and recent 5 students |
| `GET` | `/api/students/:id` | Retrieve a single student record by numeric ID |
| `POST` | `/api/students` | Create a new student (`409` on duplicate `student_id` or `email`) |
| `PUT` | `/api/students/:id` | Update an existing student record |
| `DELETE` | `/api/students/:id` | Permanently delete a student record |
| `POST` | `/api/students/bulk` | Bulk import up to 200 students in a transaction, skipping duplicates |
| `POST` | `/api/students/seed` | Idempotently restore the 8 initial sample students |
| `DELETE` | `/api/students/clear?confirm=true` | Clear all student records from MySQL |

---

## Cloud Deployment Guide

### Option A: Vercel Multi-Service Deployment (Recommended for Vercel)
This repository includes a root `vercel.json` configured with **Vercel Services** (currently in Beta on all plans) to deploy `frontend/` (Vite SPA) and `backend/` (Express API) together as one Vercel project under a single domain:
1. Provision a managed MySQL 8 database (e.g., via Vercel Marketplace, Railway, Aiven, or TiDB Cloud).
2. Set environment variables in your Vercel project:
   - `DATABASE_URL=mysql://<user>:<password>@<host>:<port>/<database>`
   - `DB_SSL=true` (if required by your MySQL provider)
   - `AUTO_SEED_ON_INIT=true`
3. Test locally with `vercel dev` (or `vercel dev -L`), then deploy with `vercel` or Git integration.
   - Public traffic to `/api/(.*)` routes to `backend`, and `/(.*)` routes to `frontend` with SPA fallback to `/index.html`.

### Option B: Single-Service Container / PaaS Deployment (Render / Railway / Docker)
1. Provision a managed MySQL 8 database (e.g., **Railway MySQL**, **Aiven for MySQL**, or **TiDB Cloud**).
2. Connect this repository to **Render** (`render.yaml` included) or **Railway** (`railway.json` included), or build the `Dockerfile`.
3. Set environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL=mysql://<user>:<password>@<host>:<port>/<database>`
   - `DB_SSL=true` (if required by your managed MySQL provider)
   - `CORS_ORIGIN=*`
4. Deploy! Express builds/serves `frontend/dist` and `/api/*` from the same domain.
