const pool = require('../db/pool');

async function migrate() {
  try {
    console.log('Starting migration: add_profile_theme...');
    await pool.query("ALTER TABLE students ADD COLUMN IF NOT EXISTS profile_theme VARCHAR(50) DEFAULT 'Indigo';");
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
