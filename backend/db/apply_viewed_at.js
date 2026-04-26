const fs = require('fs');
const path = require('path');
const pool = require('./pool');
(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'add_viewed_at.sql'), 'utf8');
  await pool.query(sql);
  console.log('applications.viewed_at added.');
  await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
