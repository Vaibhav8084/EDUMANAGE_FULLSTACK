const { pool } = require('../config/db');

const UPDATABLE_FIELDS = [
  'student_id',
  'full_name',
  'email',
  'phone',
  'date_of_birth',
  'gender',
  'department',
  'course',
  'semester',
  'academic_year',
  'enrollment_date',
  'status',
  'city',
  'state',
  'country',
  'is_sample',
];

const SORT_CLAUSE_MAP = {
  'date-desc': 'enrollment_date DESC, id DESC',
  'date-asc': 'enrollment_date ASC, id ASC',
  'name-asc': 'full_name ASC, id ASC',
  'name-desc': 'full_name DESC, id DESC',
  'id-asc': 'student_id ASC, id ASC',
  'id-desc': 'student_id DESC, id DESC',
  newest: 'id DESC',
};

/**
 * Escape SQL LIKE wildcard characters using `!` so user search input is matched literally.
 * @param {string} value
 * @returns {string}
 */
function escapeLikePattern(value) {
  return value.replace(/[!%_]/g, '!$&');
}

/**
 * Normalize raw MySQL row values into clean JSON types.
 * @param {object|null} row
 * @returns {object|null}
 */
function normalizeStudentRow(row) {
  if (!row) return null;
  return {
    ...row,
    id: Number(row.id),
    semester: row.semester !== null && row.semester !== undefined ? Number(row.semester) : null,
    is_sample: Boolean(row.is_sample),
  };
}

const StudentModel = {
  UPDATABLE_FIELDS,
  SORT_KEYS: Object.keys(SORT_CLAUSE_MAP),

  /**
   * Find a student record by primary key ID.
   * @param {number} id
   * @returns {Promise<object|null>}
   */
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [id]);
    return normalizeStudentRow(rows[0] || null);
  },

  /**
   * Check whether a student_id or email already exists (case-insensitive),
   * optionally excluding a record ID.
   * @param {{ student_id?: string, email?: string, excludeId?: number }} params
   * @returns {Promise<{ field: 'student_id' | 'email', value: string } | null>}
   */
  async findDuplicate({ student_id, email, excludeId }) {
    const conditions = [];
    const values = [];

    if (student_id) {
      conditions.push('LOWER(student_id) = LOWER(?)');
      values.push(student_id);
    }

    if (email) {
      conditions.push('LOWER(email) = LOWER(?)');
      values.push(email);
    }

    if (conditions.length === 0) {
      return null;
    }

    let query = `SELECT id, student_id, email FROM students WHERE (${conditions.join(' OR ')})`;
    if (excludeId !== undefined && excludeId !== null) {
      query += ' AND id != ?';
      values.push(excludeId);
    }
    query += ' LIMIT 1';

    const [rows] = await pool.query(query, values);
    if (rows.length === 0) {
      return null;
    }

    const existing = rows[0];
    if (student_id && existing.student_id.toLowerCase() === student_id.toLowerCase()) {
      return { field: 'student_id', value: existing.student_id };
    }
    return { field: 'email', value: existing.email };
  },

  /**
   * Insert a new student record and return the created row.
   * @param {object} data
   * @returns {Promise<object>}
   */
  async create(data) {
    const query = `
      INSERT INTO students (
        student_id,
        full_name,
        email,
        phone,
        date_of_birth,
        gender,
        department,
        course,
        semester,
        academic_year,
        enrollment_date,
        status,
        city,
        state,
        country,
        is_sample
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      data.student_id,
      data.full_name,
      data.email,
      data.phone ?? null,
      data.date_of_birth ?? null,
      data.gender ?? null,
      data.department,
      data.course,
      data.semester ?? null,
      data.academic_year ?? null,
      data.enrollment_date ?? null,
      data.status || 'Active',
      data.city ?? null,
      data.state ?? null,
      data.country ?? null,
      data.is_sample ? 1 : 0,
    ];

    const [result] = await pool.query(query, values);
    return this.findById(result.insertId);
  },

  /**
   * Retrieve paginated students with server-side search, filters, and sorting.
   * @param {{ page?: number, limit?: number, search?: string, department?: string, status?: string, semester?: number, sortBy?: string }} options
   * @returns {Promise<{ students: object[], pagination: object }>}
   */
  async findAll({
    page = 1,
    limit = 10,
    search,
    department,
    status,
    semester,
    sortBy = 'date-desc',
  }) {
    const whereClauses = [];
    const params = [];

    if (search) {
      const pattern = `%${escapeLikePattern(search)}%`;
      whereClauses.push(
        "(full_name LIKE ? ESCAPE '!' OR student_id LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!' OR department LIKE ? ESCAPE '!' OR course LIKE ? ESCAPE '!' OR COALESCE(city, '') LIKE ? ESCAPE '!' OR COALESCE(country, '') LIKE ? ESCAPE '!')"
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern);
    }

    if (department) {
      whereClauses.push('department = ?');
      params.push(department);
    }

    if (status) {
      whereClauses.push('status = ?');
      params.push(status);
    }

    if (semester !== undefined && semester !== null) {
      whereClauses.push('semester = ?');
      params.push(Number(semester));
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) AS total FROM students ${whereSql}`;
    const [countRows] = await pool.query(countQuery, params);
    const total = Number(countRows[0].total) || 0;

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const effectivePage = total === 0 ? 1 : Math.min(page, totalPages);
    const offset = (effectivePage - 1) * limit;
    const orderBySql = SORT_CLAUSE_MAP[sortBy] || SORT_CLAUSE_MAP['date-desc'];

    const dataQuery = `
      SELECT *
      FROM students
      ${whereSql}
      ORDER BY ${orderBySql}
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(dataQuery, [...params, limit, offset]);

    return {
      students: rows.map(normalizeStudentRow),
      pagination: {
        total,
        page: effectivePage,
        limit,
        totalPages,
        hasNextPage: total > 0 && effectivePage < totalPages,
        hasPrevPage: total > 0 && effectivePage > 1,
      },
    };
  },

  /**
   * Update a student record by primary key ID and return the updated row.
   * @param {number} id
   * @param {object} data
   * @returns {Promise<object|null>}
   */
  async updateById(id, data) {
    const setClauses = [];
    const values = [];

    for (const field of UPDATABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data, field)) {
        setClauses.push(`${field} = ?`);
        values.push(field === 'is_sample' ? (data[field] ? 1 : 0) : data[field]);
      }
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const query = `UPDATE students SET ${setClauses.join(', ')} WHERE id = ?`;
    await pool.query(query, values);

    return this.findById(id);
  },

  /**
   * Delete a student record by primary key ID.
   * @param {number} id
   * @returns {Promise<boolean>} True if a row was deleted.
   */
  async deleteById(id) {
    const [result] = await pool.query('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  /**
   * Bulk insert non-duplicate student records in a transaction.
   * @param {object[]} records
   * @returns {Promise<{ insertedCount: number, skippedCount: number, inserted: object[] }>}
   */
  async bulkCreate(records) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existingRows] = await connection.query(
        'SELECT student_id, email FROM students'
      );
      const existingIds = new Set(
        existingRows.map((row) => row.student_id.trim().toLowerCase())
      );
      const existingEmails = new Set(
        existingRows.map((row) => row.email.trim().toLowerCase())
      );

      const insertSql = `
        INSERT INTO students (
          student_id, full_name, email, phone, date_of_birth, gender,
          department, course, semester, academic_year, enrollment_date,
          status, city, state, country, is_sample
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const insertedIds = [];
      let skippedCount = 0;

      for (const item of records) {
        const regKey = String(item.student_id || '').trim().toLowerCase();
        const emailKey = String(item.email || '').trim().toLowerCase();

        if (!regKey || !emailKey || existingIds.has(regKey) || existingEmails.has(emailKey)) {
          skippedCount += 1;
          continue;
        }

        existingIds.add(regKey);
        existingEmails.add(emailKey);

        const [result] = await connection.query(insertSql, [
          item.student_id,
          item.full_name,
          item.email,
          item.phone ?? null,
          item.date_of_birth ?? null,
          item.gender ?? null,
          item.department,
          item.course,
          item.semester ?? null,
          item.academic_year ?? null,
          item.enrollment_date ?? null,
          item.status || 'Active',
          item.city ?? null,
          item.state ?? null,
          item.country ?? null,
          item.is_sample ? 1 : 0,
        ]);

        insertedIds.push(result.insertId);
      }

      await connection.commit();

      let inserted = [];
      if (insertedIds.length > 0) {
        const placeholders = insertedIds.map(() => '?').join(', ');
        const [rows] = await pool.query(
          `SELECT * FROM students WHERE id IN (${placeholders}) ORDER BY id DESC`,
          insertedIds
        );
        inserted = rows.map(normalizeStudentRow);
      }

      return {
        insertedCount: insertedIds.length,
        skippedCount,
        inserted,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  /**
   * Delete all student records from the table.
   * @returns {Promise<number>} Number of deleted rows.
   */
  async deleteAll() {
    const [result] = await pool.query('DELETE FROM students');
    return Number(result.affectedRows) || 0;
  },

  /**
   * Retrieve aggregate student counts, department distribution, and recent students.
   * @returns {Promise<object>}
   */
  async getStats() {
    const summaryQuery = `
      SELECT
        COUNT(*) AS total_students,
        COALESCE(SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END), 0) AS active_students,
        COALESCE(SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END), 0) AS inactive_students,
        COALESCE(SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END), 0) AS graduated_students,
        COALESCE(SUM(CASE WHEN is_sample = 0 THEN 1 ELSE 0 END), 0) AS custom_students,
        COALESCE(
          SUM(
            CASE
              WHEN enrollment_date IS NOT NULL
                AND enrollment_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                AND enrollment_date <= DATE_ADD(CURDATE(), INTERVAL 1 DAY)
              THEN 1 ELSE 0
            END
          ),
          0
        ) AS recent_students,
        COUNT(DISTINCT department) AS active_departments
      FROM students
    `;

    const departmentQuery = `
      SELECT department, COUNT(*) AS count
      FROM students
      GROUP BY department
      ORDER BY count DESC, department ASC
    `;

    const recentQuery = `
      SELECT *
      FROM students
      ORDER BY enrollment_date DESC, id DESC
      LIMIT 5
    `;

    const [[summary]] = await pool.query(summaryQuery);
    const [departments] = await pool.query(departmentQuery);
    const [recentRows] = await pool.query(recentQuery);

    return {
      totalStudents: Number(summary.total_students) || 0,
      activeStudents: Number(summary.active_students) || 0,
      inactiveStudents: Number(summary.inactive_students) || 0,
      graduatedStudents: Number(summary.graduated_students) || 0,
      customStudentsCount: Number(summary.custom_students) || 0,
      recentStudentsCount: Number(summary.recent_students) || 0,
      activeDepartmentsCount: Number(summary.active_departments) || 0,
      departmentCounts: departments.map((row) => ({
        department: row.department,
        count: Number(row.count) || 0,
      })),
      recentStudents: recentRows.map(normalizeStudentRow),
    };
  },
};

module.exports = StudentModel;
