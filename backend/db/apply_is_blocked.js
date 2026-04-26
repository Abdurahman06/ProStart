const fs = require('fs');
const path = require('path');
const pool = require('./pool');
(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'add_is_blocked.sql'), 'utf8');
  await pool.query(sql);
  console.log('users.is_blocked added.');
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
