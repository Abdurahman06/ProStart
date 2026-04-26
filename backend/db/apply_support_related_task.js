const fs = require('fs');
const path = require('path');
const pool = require('./pool');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'add_support_related_task.sql'), 'utf8');
  await pool.query(sql);
  console.log('support_tickets.related_task_id ready.');
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
