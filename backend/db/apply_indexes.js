const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'add_indexes.sql'), 'utf8');
  try {
    await pool.query(sql);
    console.log('Indexes applied OK.');
  } catch (e) {
    // Some tables may not exist if migrations are incomplete — log and continue.
    if (e.code === '42P01') {
      console.warn('Some tables missing (42P01). Run failing statements individually.');
      console.warn(e.message);
    } else {
      throw e;
    }
  }
  await pool.end();
}

main().catch(err => { console.error(err); process.exit(1); });
