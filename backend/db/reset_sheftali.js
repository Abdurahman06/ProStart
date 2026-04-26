// node db/reset_sheftali.js  — сбрасывает пароль аккаунта Sheftali33@gmail.com на NewPass123!
require('dotenv').config();
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const newPassword = 'NewPass123!';
  const email = 'sheftali33@gmail.com';
  const hash = await bcrypt.hash(newPassword, 10);

  const r = await pool.query(
    'UPDATE users SET password_hash = $1, is_blocked = false WHERE LOWER(email) = LOWER($2) RETURNING user_id, email, LENGTH(password_hash) AS len',
    [hash, email]
  );
  console.log(r.rows);
  console.log('New password:', newPassword);
  await pool.end();
})();
