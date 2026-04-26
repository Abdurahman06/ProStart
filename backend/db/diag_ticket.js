// node db/diag_ticket.js — diagnoses why "Изучить" doesn't show task chats
require('dotenv').config();
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const tickets = await pool.query(`
    SELECT ticket_id, user_id, subject, status, assigned_admin_id, related_task_id
    FROM support_tickets
    ORDER BY ticket_id DESC
    LIMIT 10
  `);
  console.log('=== Latest 10 tickets ===');
  console.table(tickets.rows);

  for (const t of tickets.rows) {
    if (!t.related_task_id) continue;
    console.log(`\n--- Chats for task ${t.related_task_id} (ticket #${t.ticket_id}) ---`);
    const chats = await pool.query(`
      SELECT c.chat_id, c.task_id, c.chat_type,
             array_agg(cp.user_id ORDER BY cp.user_id) AS participants
      FROM chats c
      LEFT JOIN chat_participants cp ON cp.chat_id = c.chat_id
      WHERE c.task_id = $1
      GROUP BY c.chat_id
    `, [t.related_task_id]);
    console.table(chats.rows);

    const task = await pool.query(
      'SELECT task_id, title, status, company_id, assigned_to FROM tasks WHERE task_id = $1',
      [t.related_task_id]
    );
    console.log('Task:', task.rows[0]);
  }
  await pool.end();
})();
