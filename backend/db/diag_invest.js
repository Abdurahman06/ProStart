// Repeats the exact SQL flow that GET /api/chats?investigate=9 would do for admin user_id=9.
require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const adminUserId = 9; // Super Admin
  const ticketId = 9;

  // Step 1: own chats
  const own = await pool.query(
    `SELECT DISTINCT c.chat_id
       FROM chats c
       JOIN chat_participants cp ON cp.chat_id = c.chat_id
      WHERE cp.user_id = $1`,
    [adminUserId]
  );
  console.log('OWN chat_ids for admin', adminUserId, '→', own.rows.map(r => r.chat_id));

  // Step 2: investigate
  const tk = await pool.query(
    `SELECT t.related_task_id, t.assigned_admin_id, t.status
       FROM support_tickets t
      WHERE t.ticket_id = $1 AND t.assigned_admin_id = $2 AND t.status <> 'closed'`,
    [ticketId, adminUserId]
  );
  console.log('Ticket lookup result rows:', tk.rows);

  if (tk.rows[0]?.related_task_id) {
    const inv = await pool.query(`SELECT chat_id FROM chats WHERE task_id = $1`, [tk.rows[0].related_task_id]);
    console.log('INVESTIGATION chats added:', inv.rows.map(r => r.chat_id));
  } else {
    console.log('NO INVESTIGATION CHATS — relatedTaskId is null OR ticket not assigned/closed');
  }

  await pool.end();
})();
