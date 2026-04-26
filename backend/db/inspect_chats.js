const pool = require('./pool');
async function main() {
  const { rows } = await pool.query(`
    SELECT c.chat_id, c.task_id, c.chat_type,
      (SELECT array_agg(cp.user_id ORDER BY cp.user_id)
         FROM chat_participants cp WHERE cp.chat_id = c.chat_id) AS participants,
      (SELECT COUNT(*) FROM messages m WHERE m.chat_id = c.chat_id) AS msg_count
    FROM chats c
    ORDER BY c.chat_id
  `);
  console.log(JSON.stringify(rows, null, 2));

  // Find duplicates: same task_id + same participants pair
  const { rows: dups } = await pool.query(`
    SELECT c.task_id,
      (SELECT array_agg(cp.user_id ORDER BY cp.user_id)
         FROM chat_participants cp WHERE cp.chat_id = c.chat_id) AS pair,
      array_agg(c.chat_id ORDER BY c.chat_id) AS chat_ids,
      COUNT(*) AS dup_count
    FROM chats c
    WHERE (SELECT COUNT(*) FROM chat_participants WHERE chat_id = c.chat_id) = 2
    GROUP BY c.task_id,
      (SELECT array_agg(cp.user_id ORDER BY cp.user_id)
         FROM chat_participants cp WHERE cp.chat_id = c.chat_id)
    HAVING COUNT(*) > 1
  `);
  console.log('\n=== DUPLICATES ===');
  console.log(JSON.stringify(dups, null, 2));

  await pool.end();
}
main().catch(e => { console.error(e); process.exit(1); });
