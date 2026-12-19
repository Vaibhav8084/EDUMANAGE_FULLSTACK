const mysql = require('mysql2/promise');

const CREATE_STUDENTS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL,
    date_of_birth DATE NULL,
    gender VARCHAR(30) NULL,
    department VARCHAR(100) NOT NULL,
    course VARCHAR(100) NOT NULL,
    semester INT NULL,
    academic_year VARCHAR(30) NULL,
    enrollment_date DATE NULL,
    status ENUM('Active', 'Inactive', 'Graduated') NOT NULL DEFAULT 'Active',
    city VARCHAR(80) NULL,
    state VARCHAR(80) NULL,
    country VARCHAR(80) NULL,
    is_sample TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_students_department (department),
    INDEX idx_students_status (status),
    INDEX idx_students_semester (semester),
    INDEX idx_students_full_name (full_name),
    INDEX idx_students_enrollment_date (enrollment_date)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const REQUIRED_COLUMN_MIGRATIONS = [
  { name: 'date_of_birth', definition: 'DATE NULL AFTER phone' },
  { name: 'city', definition: 'VARCHAR(80) NULL AFTER status' },
  { name: 'state', definition: 'VARCHAR(80) NULL AFTER city' },
  { name: 'country', definition: 'VARCHAR(80) NULL AFTER state' },
  { name: 'is_sample', definition: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER country' },
];

/**
 * Resolve MySQL connection settings from DATABASE_URL/MYSQL_URL or DB_* env vars.
 * Credentials are never hardcoded in source code.
 */
function resolveDbConfig() {
  const connectionUrl =
    process.env.DATABASE_URL ||
    process.env.MYSQL_URL ||
    process.env.MYSQL_PUBLIC_URL;

  const useSslByEnv = String(process.env.DB_SSL || '').toLowerCase() === 'true';

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    const dbName = parsed.pathname.replace(/^\//, '');
    if (!dbName) {
      throw new Error('DATABASE_URL must include a database name in the path');
    }

    const rawSslParam = (parsed.searchParams.get('ssl-mode') || parsed.searchParams.get('ssl') || '').trim();
    const sslParam = rawSslParam.toLowerCase();
    let parsedSslConfig = null;
    if (rawSslParam.startsWith('{')) {
      try {
        parsedSslConfig = JSON.parse(rawSslParam);
      } catch {
        parsedSslConfig = null;
      }
    }
    const enableSsl =
      useSslByEnv ||
      Boolean(parsedSslConfig) ||
      ['required', 'true', 'verify_identity', 'verify_ca'].includes(sslParam);

    return {
      isUrlConfig: true,
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: dbName,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
      queueLimit: 0,
      dateStrings: ['DATE'],
      ...(enableSsl && {
        ssl: parsedSslConfig || {
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
        },
      }),
    };
  }

  const missingVars = ['DB_HOST', 'DB_USER', 'DB_NAME'].filter(
    (key) => !process.env[key]
  );

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required database environment variable(s): ${missingVars.join(', ')}`
    );
  }

  return {
    isUrlConfig: false,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    dateStrings: ['DATE'],
    ...(useSslByEnv && {
      ssl: {
        rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      },
    }),
  };
}

let poolInstance = null;
let resolvedMeta = null;

function getPoolContext() {
  if (!poolInstance || !resolvedMeta) {
    const config = resolveDbConfig();
    const { isUrlConfig, ...poolOptions } = config;
    if (!process.env.DB_CONNECTION_LIMIT && process.env.VERCEL) {
      poolOptions.connectionLimit = 5;
    }
    poolInstance = mysql.createPool(poolOptions);
    resolvedMeta = { isUrlConfig, poolOptions };
  }
  return { instance: poolInstance, ...resolvedMeta };
}

const pool = {
  query: (...args) => getPoolContext().instance.query(...args),
  execute: (...args) => getPoolContext().instance.execute(...args),
  getConnection: (...args) => getPoolContext().instance.getConnection(...args),
  async end() {
    if (poolInstance) {
      const current = poolInstance;
      poolInstance = null;
      resolvedMeta = null;
      await current.end();
    }
  },
};

function getDatabaseName() {
  try {
    return getPoolContext().poolOptions.database;
  } catch {
    return process.env.DB_NAME || '';
  }
}

/**
 * Create the target database (when privileged), ensure the `students` table
 * and all columns exist, and optionally seed sample data on first creation.
 * @param {{ seedOnNewTable?: boolean, seedRecords?: object[] }} options
 * @returns {Promise<{ database: string, tableCreated: boolean, seededCount: number }>}
 */
async function ensureDatabaseSchema({ seedOnNewTable = false, seedRecords = [] } = {}) {
  const { instance, isUrlConfig, poolOptions } = getPoolContext();
  const dbName = poolOptions.database;
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid database name "${dbName}"`);
  }

  if (!isUrlConfig) {
    const serverConfig = { ...poolOptions };
    delete serverConfig.database;
    let adminConn;
    try {
      adminConn = await mysql.createConnection(serverConfig);
      await adminConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } catch (err) {
      // Restricted cloud users may lack CREATE DATABASE privileges when DB already exists
      if (err.code !== 'ER_DBACCESS_DENIED_ERROR' && err.code !== 'ER_ACCESS_DENIED_ERROR') {
        throw err;
      }
    } finally {
      if (adminConn) {
        await adminConn.end();
      }
    }
  }

  const connection = await instance.getConnection();
  try {
    await connection.ping();

    const [existingTables] = await connection.query(
      'SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = ? AND table_name = ?',
      [dbName, 'students']
    );
    const tableExisted = Number(existingTables[0]?.cnt || 0) > 0;

    await connection.query(CREATE_STUDENTS_TABLE_SQL);

    if (tableExisted) {
      const [colRows] = await connection.query(
        'SELECT COLUMN_NAME FROM information_schema.columns WHERE table_schema = ? AND table_name = ?',
        [dbName, 'students']
      );
      const existingCols = new Set(colRows.map((c) => c.COLUMN_NAME));
      for (const migration of REQUIRED_COLUMN_MIGRATIONS) {
        if (!existingCols.has(migration.name)) {
          await connection.query(
            `ALTER TABLE students ADD COLUMN \`${migration.name}\` ${migration.definition}`
          );
        }
      }
    }

    let seededCount = 0;
    if (!tableExisted && seedOnNewTable && seedRecords.length > 0) {
      const insertSql = `
        INSERT IGNORE INTO students (
          student_id, full_name, email, phone, date_of_birth, gender,
          department, course, semester, academic_year, enrollment_date,
          status, city, state, country, is_sample
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      for (const student of seedRecords) {
        const [result] = await connection.query(insertSql, [
          student.student_id,
          student.full_name,
          student.email,
          student.phone ?? null,
          student.date_of_birth ?? null,
          student.gender ?? null,
          student.department,
          student.course,
          student.semester ?? null,
          student.academic_year ?? null,
          student.enrollment_date ?? null,
          student.status || 'Active',
          student.city ?? null,
          student.state ?? null,
          student.country ?? null,
          student.is_sample ? 1 : 0,
        ]);
        seededCount += result.affectedRows || 0;
      }
    }

    return {
      database: dbName,
      tableCreated: !tableExisted,
      seededCount,
    };
  } finally {
    connection.release();
  }
}

/**
 * Verify MySQL connectivity using a pooled connection.
 */
async function verifyDatabaseConnection() {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.ping();
    return true;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

/**
 * Check database health for the /api/health endpoint.
 * @returns {Promise<{connected: boolean, database: string, latencyMs?: number, error?: string}>}
 */
async function checkDatabaseHealth() {
  const start = Date.now();
  let connection;
  let dbName = '';
  try {
    const context = getPoolContext();
    dbName = context.poolOptions.database;
    connection = await context.instance.getConnection();
    await connection.query('SELECT 1 AS ok');
    return {
      connected: true,
      database: dbName,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      connected: false,
      database: dbName,
      error: error.code || 'DB_CONNECTION_ERROR',
    };
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  pool,
  getDatabaseName,
  ensureDatabaseSchema,
  verifyDatabaseConnection,
  checkDatabaseHealth,
};
