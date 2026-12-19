const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Isolate integration tests in a dedicated MySQL test database
const baseDbName = process.env.DB_NAME || 'student_management_fullstack';
process.env.DB_NAME = process.env.TEST_DB_NAME || `${baseDbName}_test`;
process.env.NODE_ENV = 'test';
process.env.SERVE_FRONTEND = 'false';

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ensureDatabaseSchema, pool } = require('../config/db');
const { app } = require('../server');

let server;
let baseUrl;
let createdStudentId;

async function apiJson(route, options = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const body = await response.json();
  return { status: response.status, body };
}

describe('Full Stack Student Management API (MySQL Integration)', () => {
  before(async () => {
    await ensureDatabaseSchema({ seedOnNewTable: false });
    await pool.query('DELETE FROM students');

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await pool.query('DELETE FROM students').catch(() => {});
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end().catch(() => {});
  });

  it('GET /api/health returns UP server and CONNECTED MySQL database', async () => {
    const { status, body } = await apiJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.server, 'UP');
    assert.equal(body.data.database.status, 'CONNECTED');
    assert.equal(body.data.database.name, process.env.DB_NAME);
  });

  it('POST /api/students creates a student with all 15 profile fields persisted in MySQL', async () => {
    const payload = {
      student_id: 'TEST-2026-001',
      full_name: 'Riya Deshmukh',
      email: 'riya.deshmukh@edumanage.edu',
      phone: '+91 98765 11223',
      date_of_birth: '2004-06-18',
      gender: 'Female',
      department: 'Computer Science',
      course: 'B.Tech Computer Science',
      semester: 5,
      academic_year: '3rd Year',
      enrollment_date: '2026-12-05',
      status: 'Active',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
    };

    const { status, body } = await apiJson('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    assert.equal(status, 201);
    assert.equal(body.success, true);
    assert.ok(Number.isInteger(body.data.id));
    createdStudentId = body.data.id;
    assert.equal(body.data.student_id, 'TEST-2026-001');
    assert.equal(body.data.date_of_birth, '2004-06-18');
    assert.equal(body.data.city, 'Pune');
    assert.equal(body.data.state, 'Maharashtra');
    assert.equal(body.data.country, 'India');
    assert.equal(body.data.semester, 5);
  });

  it('POST /api/students returns 409 Conflict for duplicate student_id or email', async () => {
    const duplicateIdRes = await apiJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({
        student_id: 'test-2026-001',
        full_name: 'Duplicate ID User',
        email: 'unique.other@edumanage.edu',
        department: 'Computer Science',
        course: 'B.Tech Computer Science',
      }),
    });
    assert.equal(duplicateIdRes.status, 409);
    assert.equal(duplicateIdRes.body.success, false);

    const duplicateEmailRes = await apiJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({
        student_id: 'TEST-2026-999',
        full_name: 'Duplicate Email User',
        email: 'RIYA.DESHMUKH@edumanage.edu',
        department: 'Computer Science',
        course: 'B.Tech Computer Science',
      }),
    });
    assert.equal(duplicateEmailRes.status, 409);
    assert.equal(duplicateEmailRes.body.success, false);
  });

  it('POST /api/students returns 400 Validation failed for invalid email and missing required fields', async () => {
    const { status, body } = await apiJson('/api/students', {
      method: 'POST',
      body: JSON.stringify({
        full_name: 'Incomplete Student',
        email: 'not-an-email',
      }),
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, 'Validation failed');
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 3);
  });

  it('POST /api/students/bulk inserts non-duplicate rows and skips duplicates', async () => {
    const { status, body } = await apiJson('/api/students/bulk', {
      method: 'POST',
      body: JSON.stringify({
        students: [
          {
            student_id: 'TEST-2026-001', // duplicate
            full_name: 'Riya Duplicate',
            email: 'dup@edumanage.edu',
            department: 'Computer Science',
            course: 'B.Tech Computer Science',
          },
          {
            student_id: 'TEST-2026-002',
            full_name: 'Kabir Malhotra',
            email: 'kabir.malhotra@edumanage.edu',
            department: 'Data Science & AI',
            course: 'B.Tech Artificial Intelligence',
            semester: 3,
            status: 'Active',
            city: 'Delhi',
            country: 'India',
            enrollment_date: '2026-12-10',
          },
          {
            student_id: 'TEST-2026-003',
            full_name: 'Maya Lin',
            email: 'maya.lin@edumanage.edu',
            department: 'Design & Digital Media',
            course: 'B.Des Product & UX Design',
            semester: 7,
            status: 'Graduated',
            city: 'Singapore',
            country: 'Singapore',
            enrollment_date: '2026-11-01',
          },
        ],
      }),
    });

    assert.equal(status, 201);
    assert.equal(body.data.insertedCount, 2);
    assert.equal(body.data.skippedCount, 1);
  });

  it('GET /api/students supports server-side search, filters, sorting, and pagination', async () => {
    // Search by city/name/course
    const searchRes = await apiJson('/api/students?search=Pune');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].student_id, 'TEST-2026-001');

    // Filter by department + status + semester
    const filterRes = await apiJson(
      '/api/students?department=Data%20Science%20%26%20AI&status=Active&semester=3'
    );
    assert.equal(filterRes.status, 200);
    assert.equal(filterRes.body.data.length, 1);
    assert.equal(filterRes.body.data[0].full_name, 'Kabir Malhotra');

    // Sort by name-asc with pagination limit=2
    const page1 = await apiJson('/api/students?page=1&limit=2&sortBy=name-asc');
    assert.equal(page1.status, 200);
    assert.equal(page1.body.data.length, 2);
    assert.equal(page1.body.pagination.total, 3);
    assert.equal(page1.body.pagination.totalPages, 2);
    assert.equal(page1.body.pagination.hasNextPage, true);
    assert.equal(page1.body.data[0].full_name, 'Kabir Malhotra');
    assert.equal(page1.body.data[1].full_name, 'Maya Lin');

    const page2 = await apiJson('/api/students?page=2&limit=2&sortBy=name-asc');
    assert.equal(page2.status, 200);
    assert.equal(page2.body.data.length, 1);
    assert.equal(page2.body.pagination.hasPrevPage, true);
    assert.equal(page2.body.data[0].full_name, 'Riya Deshmukh');
  });

  it('GET /api/students/stats returns live SQL counts, departmentCounts, and recentStudents', async () => {
    const { status, body } = await apiJson('/api/students/stats');
    assert.equal(status, 200);
    assert.equal(body.data.totalStudents, 3);
    assert.equal(body.data.activeStudents, 2);
    assert.equal(body.data.graduatedStudents, 1);
    assert.equal(body.data.activeDepartmentsCount, 3);
    assert.ok(Array.isArray(body.data.recentStudents) && body.data.recentStudents.length === 3);
  });

  it('GET /api/students/:id and PUT /api/students/:id retrieve and update fields including nullable clears', async () => {
    const getRes = await apiJson(`/api/students/${createdStudentId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.full_name, 'Riya Deshmukh');

    const putRes = await apiJson(`/api/students/${createdStudentId}`, {
      method: 'PUT',
      body: JSON.stringify({
        semester: 6,
        status: 'Inactive',
        city: '',
      }),
    });

    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.semester, 6);
    assert.equal(putRes.body.data.status, 'Inactive');
    assert.equal(putRes.body.data.city, null);
  });

  it('DELETE /api/students/:id deletes the student and subsequent GET returns 404', async () => {
    const delRes = await apiJson(`/api/students/${createdStudentId}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);

    const getMissing = await apiJson(`/api/students/${createdStudentId}`);
    assert.equal(getMissing.status, 404);
    assert.equal(getMissing.body.success, false);
  });

  it('POST /api/students/seed and DELETE /api/students/clear manage sample data safely', async () => {
    const seedRes = await apiJson('/api/students/seed', { method: 'POST' });
    assert.equal(seedRes.status, 200);
    assert.equal(seedRes.body.data.insertedCount, 8);

    const unconfirmedClear = await apiJson('/api/students/clear', { method: 'DELETE' });
    assert.equal(unconfirmedClear.status, 400);

    const confirmedClear = await apiJson('/api/students/clear?confirm=true', {
      method: 'DELETE',
    });
    assert.equal(confirmedClear.status, 200);
    assert.equal(confirmedClear.body.data.deletedCount, 10);
  });
});
