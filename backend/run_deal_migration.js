
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  try {
    const migrationPath = path.join(__dirname, 'db/migrate_deal_process.sql');
    console.log('Reading migration from:', migrationPath);
    const sql = fs.readFileSync(migrationPath, 'utf8');
    await pool.query(sql);
    console.log('Migration SUCCESS: Deal process fields added.');
  } catch (err) {
    console.error('Migration FAILED:', err.message);
  } finally {
    await pool.end();
  }
}
run();
