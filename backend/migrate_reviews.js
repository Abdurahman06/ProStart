const pool = require('./db/pool');

async function migrate() {
  try {
    console.log('Starting migration: adding review columns to portfolios...');
    await pool.query(`
      ALTER TABLE portfolios 
      ADD COLUMN IF NOT EXISTS review_text TEXT, 
      ADD COLUMN IF NOT EXISTS review_author VARCHAR(255);
    `);
    console.log('Migration successful!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
