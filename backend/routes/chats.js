const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Helper: build chat object
async function buildChat(chatId) {
  const chatRes = await pool.query('SELECT * FROM chats WHERE chat_id = $1', [chatId]);
  if (!chatRes.rows.length) return null;
  const chat = chatRes.rows[0];

  const partRes = await pool.query(
    'SELECT user_id FROM chat_participants WHERE chat_id = $1 ORDER BY user_id',
    [chatId]
  );

  const msgRes = await pool.query(
    'SELECT sender_id as "senderId", text, created_at FROM messages WHERE chat_id = $1 ORDER BY created_at',
    [chatId]
  );

  return {
    id: chat.chat_id,
    taskId: chat.task_id,
    chatType: chat.chat_type,
    participants: partRes.rows.map(r => r.user_id),
    messages: msgRes.rows.map(m => ({
      senderId: m.senderId,
      text: m.text,
      timestamp: new Date(m.created_at).getTime(),
    })),
  };
}

// GET /api/chats — my chats
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT c.chat_id
       FROM chats c
       JOIN chat_participants cp ON cp.chat_id = c.chat_id
       WHERE cp.user_id = $1
       ORDER BY c.chat_id`,
      [req.user.userId]
    );

    const chats = await Promise.all(rows.map(r => buildChat(r.chat_id)));
    res.json(chats.filter(Boolean));
  } catch (err) {
    console.error('Get chats error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/chats/task/:taskId — find or create task chat
router.post('/task/:taskId', auth, async (req, res) => {
  try {
    const taskId = parseInt(req.params.taskId);
    const userId = req.user.userId;

    // Get task to find company
    const taskRes = await pool.query('SELECT company_id, title FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskRes.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });

    const companyId = taskRes.rows[0].company_id;
    const participants = [userId, companyId].sort((a, b) => a - b);

    // Find existing chat for this task between these participants
    const existing = await pool.query(
      `SELECT c.chat_id FROM chats c
       WHERE c.task_id = $1
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $2)
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $3)`,
      [taskId, participants[0], participants[1]]
    );

    if (existing.rows.length) {
      const chat = await buildChat(existing.rows[0].chat_id);
      return res.json(chat);
    }

    // Create new chat
    const chatRes = await pool.query(
      'INSERT INTO chats (task_id, chat_type) VALUES ($1, $2) RETURNING chat_id',
      [taskId, 'task']
    );
    const chatId = chatRes.rows[0].chat_id;

    await pool.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );

    const chat = await buildChat(chatId);
    res.status(201).json(chat);
  } catch (err) {
    console.error('Task chat error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/chats/direct/:userId — find or create direct chat
router.post('/direct/:userId', auth, async (req, res) => {
  try {
    const otherUserId = parseInt(req.params.userId);
    const userId = req.user.userId;
    const participants = [userId, otherUserId].sort((a, b) => a - b);

    // Find existing direct chat
    const existing = await pool.query(
      `SELECT c.chat_id FROM chats c
       WHERE c.task_id IS NULL
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $1)
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $2)
       AND (SELECT COUNT(*) FROM chat_participants WHERE chat_id = c.chat_id) = 2`,
      [participants[0], participants[1]]
    );

    if (existing.rows.length) {
      const chat = await buildChat(existing.rows[0].chat_id);
      return res.json(chat);
    }

    // Create new direct chat
    const chatRes = await pool.query(
      "INSERT INTO chats (chat_type) VALUES ('direct') RETURNING chat_id"
    );
    const chatId = chatRes.rows[0].chat_id;

    await pool.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );

    const chat = await buildChat(chatId);
    res.status(201).json(chat);
  } catch (err) {
    console.error('Direct chat error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/chats/:id/messages — send message
router.post('/:id/messages', auth, async (req, res) => {
  try {
    const chatId = parseInt(req.params.id);
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Сообщение не может быть пустым.' });
    }

    // Check user is participant
    const check = await pool.query(
      'SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
      [chatId, req.user.userId]
    );
    if (!check.rows.length) {
      return res.status(403).json({ error: 'Вы не участник этого чата.' });
    }

    const result = await pool.query(
      'INSERT INTO messages (chat_id, sender_id, text) VALUES ($1, $2, $3) RETURNING created_at',
      [chatId, req.user.userId, text.trim()]
    );

    res.status(201).json({
      senderId: req.user.userId,
      text: text.trim(),
      timestamp: new Date(result.rows[0].created_at).getTime(),
    });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
