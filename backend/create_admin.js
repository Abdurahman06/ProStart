const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function createAdmin() {
  try {
    const hash = await bcrypt.hash('admin123', 10);
    
    // 1. Create User
    const userRes = await pool.query(
      `INSERT INTO users (name, email, password_hash, role_id) 
       VALUES ($1, $2, $3, $4) 
       ON CONFLICT (email) DO UPDATE SET role_id = 4 
       RETURNING user_id`,
      ['Super Admin', 'admin@prostart.dev', hash, 4]
    );
    
    const userId = userRes.rows[0].user_id;

    // 2. Create Admin record (if not exists)
    await pool.query(
      'INSERT INTO admins (admin_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [userId]
    );

    // 3. Create wallet
    await pool.query(
      'INSERT INTO wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [userId]
    );

    console.log('✅ Success! Admin account created.');
    console.log('Email: admin@prostart.dev');
    console.log('Pass: admin123');
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
  } finally {
    await pool.end();
  }
}

createAdmin();
