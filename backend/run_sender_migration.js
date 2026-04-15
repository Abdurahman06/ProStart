const pool = require('./db/pool');
const fs = require('fs');
const path = require('path');

async function run() {
  try {
    console.log('Running sender_id migration...');
    const migration = fs.readFileSync(path.join(__dirname, 'db/add_sender_to_offers.sql'), 'utf8');
    await pool.query(migration);
    console.log('Migration SUCCESSFUL');
  } catch (err) {
    if (err.message.includes('already exists')) {
      console.log('Column sender_id already exists. Skipping.');
    } else {
      console.error('Migration FAILED:', err.message);
    }
  } finally {
    process.exit();
  }
}

run();
