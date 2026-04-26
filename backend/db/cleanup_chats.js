// Cleanup: (1) zombie chats with no participants; (2) duplicate chats for same (task, pair).
// Keeps the chat with the most messages (tie-breaker: smallest chat_id).
const pool = require('./pool');

async function main() {
  await pool.query('BEGIN');
  try {
    // 1) Zombie chats (no participants at all)
    const zombie = await pool.query(`
      DELETE FROM chats
      WHERE chat_id IN (
        SELECT c.chat_id FROM chats c
        LEFT JOIN chat_participants cp ON cp.chat_id = c.chat_id
        GROUP BY c.chat_id
        HAVING COUNT(cp.user_id) = 0
      )
      RETURNING chat_id
    `);
    console.log(`Deleted ${zombie.rowCount} zombie chats:`, zombie.rows.map(r => r.chat_id));

    // 2) Duplicates: same task_id (or both null) + same participant pair (2-person chats only)
    const { rows: groups } = await pool.query(`
      SELECT
        c.task_id,
        (SELECT array_agg(cp.user_id ORDER BY cp.user_id)
           FROM chat_participants cp WHERE cp.chat_id = c.chat_id) AS pair,
        array_agg(c.chat_id ORDER BY (SELECT COUNT(*) FROM messages m WHERE m.chat_id = c.chat_id) DESC, c.chat_id ASC) AS chat_ids
      FROM chats c
      WHERE (SELECT COUNT(*) FROM chat_participants WHERE chat_id = c.chat_id) = 2
      GROUP BY c.task_id,
        (SELECT array_agg(cp.user_id ORDER BY cp.user_id)
           FROM chat_participants cp WHERE cp.chat_id = c.chat_id)
      HAVING COUNT(*) > 1
    `);

    let deletedDup = 0;
    for (const g of groups) {
      const [keep, ...drop] = g.chat_ids;
      console.log(`Task=${g.task_id} pair=${g.pair}: keep=${keep}, drop=${drop.join(',')}`);
      for (const id of drop) {
        await pool.query('DELETE FROM chats WHERE chat_id = $1', [id]);
        deletedDup++;
      }
    }
    console.log(`Deleted ${deletedDup} duplicate chats`);
    await pool.query('COMMIT');
  } catch (e) {
    await pool.query('ROLLBACK');
    throw e;
  }
  await pool.end();
}

main().catch(e => { console.error(e); process.exit(1); });
