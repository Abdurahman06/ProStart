const pool = require('./db/pool');

async function check() {
  try {
    const res = await pool.query('SELECT student_id, is_premium, premium_until, profile_theme FROM students');
    console.log('Students Table:', JSON.stringify(res.rows, null, 2));
    
    // Also check current month applications for the first student
    if (res.rows.length > 0) {
        const sid = res.rows[0].student_id;
        const countRes = await pool.query(
            "SELECT COUNT(*) FROM applications WHERE student_id = $1 AND applied_at > date_trunc('month', now())",
            [sid]
        );
        console.log(`Applications for ID ${sid}:`, countRes.rows[0].count);
    }
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

check();
