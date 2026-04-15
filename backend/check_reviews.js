const pool = require('./db/pool');

async function check() {
  try {
    const { rows } = await pool.query('SELECT portfolio_id, title, review_text, review_author FROM portfolios ORDER BY created_at DESC LIMIT 5');
    console.log('Recent portfolios:', JSON.stringify(rows, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Check failed:', err);
    process.exit(1);
  }
}

check();
