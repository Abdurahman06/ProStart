const pool = require('./db/pool');

async function fixEverything() {
  try {
    console.log('Checking tasks table columns...');
    const taskColRes = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'tasks' AND column_name = 'mentor_id'
    `);

    if (taskColRes.rows.length === 0) {
      console.log('Adding missing columns to tasks table...');
      await pool.query(`
        ALTER TABLE tasks 
        ADD COLUMN mentor_id INTEGER REFERENCES mentors(mentor_id),
        ADD COLUMN mentor_share_pct INTEGER DEFAULT 0,
        ADD COLUMN payment_status VARCHAR(50) DEFAULT 'Pending'
      `);
    }

    console.log('Checking for missing wallets...');
    const usersWithoutWallets = await pool.query(`
      SELECT user_id FROM users 
      WHERE user_id NOT IN (SELECT user_id FROM wallets)
    `);

    if (usersWithoutWallets.rows.length > 0) {
      console.log(`Creating wallets for ${usersWithoutWallets.rows.length} users...`);
      for (const row of usersWithoutWallets.rows) {
        await pool.query('INSERT INTO wallets (user_id, balance, frozen_balance) VALUES ($1, 0, 0)', [row.user_id]);
      }
      console.log('Wallets created.');
    } else {
      console.log('All users have wallets.');
    }

    console.log('Checking for transactions table...');
    const transCheck = await pool.query(`
      SELECT 1 FROM information_schema.tables WHERE table_name = 'transactions'
    `);
    if (transCheck.rows.length === 0) {
      console.log('Creating transactions table...');
      await pool.query(`
        CREATE TABLE transactions (
          transaction_id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
          amount DECIMAL(12,2) NOT NULL,
          type VARCHAR(50) NOT NULL,
          task_id INTEGER REFERENCES tasks(task_id) ON DELETE SET NULL,
          description TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    }

    console.log('Schema synchronized successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error fixing schema:', err);
    process.exit(1);
  }
}

fixEverything();
