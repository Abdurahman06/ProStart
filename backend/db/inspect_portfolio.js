const pool = require('./pool');
(async () => {
  const cols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name='portfolios'");
  console.log('COLUMNS:', cols.rows.map(r => r.column_name));
  const { rows } = await pool.query('SELECT * FROM portfolios LIMIT 5');
  console.log(JSON.stringify(rows, null, 2));
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
