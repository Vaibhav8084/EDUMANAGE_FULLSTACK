const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const {
  ensureDatabaseSchema,
  checkDatabaseHealth,
  getDatabaseName,
} = require('./config/db');
const { SAMPLE_STUDENTS } = require('./config/seedData');
const studentRoutes = require('./routes/studentRoutes');
const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/errorMiddleware');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_DIST_DIR = path.resolve(__dirname, '../frontend/dist');
const FRONTEND_INDEX_FILE = path.join(FRONTEND_DIST_DIR, 'index.html');

function buildCorsOptions() {
  const rawOrigin = (process.env.CORS_ORIGIN || '*').trim();
  if (rawOrigin === '*') {
    return {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };
  }

  const allowedOrigins = rawOrigin
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`Origin "${origin}" is not allowed by CORS`);
      corsError.statusCode = 403;
      corsError.isOperational = true;
      return callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint (server + MySQL connectivity)
app.get('/api/health', async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.connected ? 200 : 503;

  res.status(statusCode).json({
    success: dbHealth.connected,
    message: dbHealth.connected
      ? 'Server and database are healthy'
      : 'Server is running, but database connection failed',
    data: {
      server: 'UP',
      environment: process.env.NODE_ENV || 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        name: dbHealth.database || getDatabaseName(),
        status: dbHealth.connected ? 'CONNECTED' : 'DISCONNECTED',
        ...(dbHealth.latencyMs !== undefined && { latencyMs: dbHealth.latencyMs }),
        ...(dbHealth.error && { error: dbHealth.error }),
      },
    },
  });
});

let schemaInitPromise = null;

function ensureInitialized() {
  if (process.env.NODE_ENV === 'test') {
    return Promise.resolve();
  }
  if (!schemaInitPromise) {
    const autoSeed = String(process.env.AUTO_SEED_ON_INIT || 'true').toLowerCase() !== 'false';
    schemaInitPromise = ensureDatabaseSchema({
      seedOnNewTable: autoSeed,
      seedRecords: SAMPLE_STUDENTS,
    }).catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }
  return schemaInitPromise;
}

// Student REST API routes (lazily ensure schema exists on serverless cold starts)
app.use(
  '/api/students',
  async (req, res, next) => {
    try {
      await ensureInitialized();
      return next();
    } catch (error) {
      return next(error);
    }
  },
  studentRoutes
);

// 404 handler for unmatched API routes
app.use('/api', notFoundHandler);

// Serve built React frontend in single-server deployments (disabled on Vercel Services)
const shouldServeFrontend =
  !process.env.VERCEL &&
  process.env.SERVE_FRONTEND !== 'false' &&
  fs.existsSync(FRONTEND_INDEX_FILE);

if (shouldServeFrontend) {
  app.use(express.static(FRONTEND_DIST_DIR));
  app.get(/^\/(?!api(?:\/|$)).*/, (req, res) => {
    res.sendFile(FRONTEND_INDEX_FILE);
  });
} else {
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Full Stack Student Management API is running',
      endpoints: {
        health: 'GET /api/health',
        students: 'GET /api/students',
        stats: 'GET /api/students/stats',
        seed: 'POST /api/students/seed',
        bulk: 'POST /api/students/bulk',
      },
    });
  });
  app.use(notFoundHandler);
}

app.use(errorHandler);

/**
 * Initialize MySQL schema and start HTTP server.
 */
async function startServer() {
  try {
    const schemaInfo = await ensureInitialized();
    console.log(
      `MySQL connected (${schemaInfo?.database || getDatabaseName()})${
        schemaInfo?.tableCreated ? ` — initialized table (${schemaInfo.seededCount} sample records seeded)` : ''
      }.`
    );

    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

    server.on('error', (err) => {
      console.error(`HTTP server error: ${err.message}`);
      process.exit(1);
    });

    return server;
  } catch (error) {
    console.error(
      `Failed to connect to MySQL database (${error.code || error.message}). Please check your .env configuration and ensure MySQL is running.`
    );
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
