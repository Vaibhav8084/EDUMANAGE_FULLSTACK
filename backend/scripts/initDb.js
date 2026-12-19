const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { ensureDatabaseSchema, pool } = require('../config/db');
const { SAMPLE_STUDENTS } = require('../config/seedData');
const StudentModel = require('../models/studentModel');

async function main() {
  try {
    const schemaResult = await ensureDatabaseSchema({
      seedOnNewTable: false,
    });
    const seedResult = await StudentModel.bulkCreate(SAMPLE_STUDENTS);

    console.log(`Database ready: ${schemaResult.database}`);
    console.log(
      `Table "students": ${schemaResult.tableCreated ? 'created' : 'verified'}`
    );
    console.log(
      `Sample seed: ${seedResult.insertedCount} inserted, ${seedResult.skippedCount} already present`
    );
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end().catch(() => {});
  }
}

main();
