
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: './.env' });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'db/premium_system.sql'), 'utf8');
    await pool.query(sql);
    console.log('Migration SUCCESS: Premium system initialized.');
  } catch (err) {
    console.error('Migration FAILED:', err.message);
  } finally {
    await pool.end();
  }
}
run();
