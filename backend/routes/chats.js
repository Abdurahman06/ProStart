const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');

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
    'SELECT message_id as id, sender_id as "senderId", text, is_read as "isRead", file_url as "fileUrl", file_name as "fileName", created_at FROM messages WHERE chat_id = $1 ORDER BY created_at',
    [chatId]
  );

  return {
    id: chat.chat_id,
    taskId: chat.task_id,
    chatType: chat.chat_type,
    participants: partRes.rows.map(r => r.user_id),
    messages: msgRes.rows.map(m => ({
      id: m.id,
      senderId: m.senderId,
      text: m.text,
      isRead: m.isRead,
      fileUrl: m.fileUrl,
      fileName: m.fileName,
      timestamp: new Date(m.created_at).getTime(),
    })),
  };
}

// GET /api/chats — my chats
router.get('/', auth, async (req, res) => {
  try {
    let query;
    let params = [];
    
    if (req.user.role === 'admin') {
      // Admins see all chats
      query = `SELECT chat_id FROM chats ORDER BY chat_id DESC`;
    } else {
      // Users see only their chats
      query = `
        SELECT DISTINCT c.chat_id
        FROM chats c
        JOIN chat_participants cp ON cp.chat_id = c.chat_id
        WHERE cp.user_id = $1
        ORDER BY c.chat_id DESC`;
      params = [req.user.userId];
    }

    const { rows } = await pool.query(query, params);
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
    const { targetUserId } = req.body;
    const userId = req.user.userId;

    console.log(`[CHAT_DEBUG] Start: taskId=${taskId}, userId=${userId}, targetUserId=${targetUserId}`);

    const taskRes = await pool.query('SELECT company_id FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskRes.rows.length) {
      console.log(`[CHAT_DEBUG] Task ${taskId} not found`);
      return res.status(404).json({ error: 'Задача не найдена.' });
    }

    const companyId = taskRes.rows[0].company_id;
    
    // Determine who are the participants
    let otherId = targetUserId ? parseInt(targetUserId) : null;
    
    if (!otherId || isNaN(otherId)) {
      if (req.user.role === 'student') {
        otherId = companyId; // student writing to company
      } else {
        console.warn(`[CHAT_DEBUG] Missing targetUserId. UserRole=${req.user.role}`);
        return res.status(400).json({ error: 'Укажите собеседника (targetUserId).' });
      }
    }

    if (otherId === userId) {
      console.log(`[CHAT_DEBUG] Self-chat attempt: ${userId}`);
      return res.status(400).json({ error: 'Нельзя создать чат с самим собой.' });
    }

    const participants = [Number(userId), Number(otherId)].sort((a, b) => a - b);
    console.log(`[CHAT_DEBUG] Participants:`, participants);
    
    if (isNaN(participants[0]) || isNaN(participants[1])) {
      console.error('[CHAT_DEBUG] Invalid IDs after Number() conversion:', { userId, otherId });
      return res.status(400).json({ error: 'Некорректные идентификаторы участников.' });
    }

    // Find existing chat for this task between EXACTLY these participants
    console.log(`[CHAT_DEBUG] Checking existing chat...`);
    const existing = await pool.query(
      `SELECT c.chat_id FROM chats c
       JOIN chat_participants cp1 ON cp1.chat_id = c.chat_id
       JOIN chat_participants cp2 ON cp2.chat_id = c.chat_id
       WHERE c.task_id = $1
       AND cp1.user_id = $2
       AND cp2.user_id = $3
       AND (SELECT COUNT(*) FROM chat_participants WHERE chat_id = c.chat_id) = 2`,
      [taskId, participants[0], participants[1]]
    );

    if (existing.rows.length) {
      console.log(`[CHAT_DEBUG] Found existing chat: ${existing.rows[0].chat_id}`);
      const chat = await buildChat(existing.rows[0].chat_id);
      return res.json(chat);
    }

    // Create new chat
    console.log(`[CHAT_DEBUG] Creating new chat...`);
    const chatRes = await pool.query(
      'INSERT INTO chats (task_id, chat_type) VALUES ($1, $2) RETURNING chat_id',
      [taskId, 'task']
    );
    const chatId = chatRes.rows[0].chat_id;
    console.log(`[CHAT_DEBUG] New chatId: ${chatId}`);

    console.log(`[CHAT_DEBUG] Adding participants...`);
    await pool.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );

    console.log(`[CHAT_DEBUG] Building final chat object...`);
    const chat = await buildChat(chatId);
    console.log(`[CHAT_DEBUG] Done.`);
    res.status(201).json(chat);
  } catch (err) {
    console.error('[CHAT_DEBUG] CRITICAL ERROR:', {
      message: err.message,
      stack: err.stack,
      dbError: err.code,
      taskId: req.params.taskId,
      targetUserId: req.body.targetUserId,
      userId: req.user?.userId
    });
    res.status(500).json({ error: `Ошибка сервера при создании чата: ${err.message}` });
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

    // Prevent students from initiating direct chats with companies
    if (req.user.role === 'student') {
      const otherUser = await pool.query('SELECT role_id FROM users WHERE user_id = $1', [otherUserId]);
      if (otherUser.rows[0]?.role_id === 3) {
        return res.status(403).json({ error: 'Вы не можете начать чат с компанией напрямую. Дождитесь отклика по задаче.' });
      }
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

// POST /api/chats/:id/messages — send message (supports files)
router.post('/:id/messages', auth, upload.single('file'), async (req, res) => {
  try {
    const chatId = parseInt(req.params.id);
    const { text } = req.body;
    let fileUrl = null;
    let fileName = null;

    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
      fileName = req.file.originalname;
    }

    if (!fileUrl && (!text || !text.trim())) {
      return res.status(400).json({ error: 'Сообщение не может быть пустым.' });
    }

    const check = await pool.query(
      'SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2',
      [chatId, req.user.userId]
    );
    
    // Allow admins to skip participant check (to intervein in disputes)
    if (!check.rows.length && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Вы не участник этого чата.' });
    }

    const result = await pool.query(
      'INSERT INTO messages (chat_id, sender_id, text, file_url, file_name) VALUES ($1, $2, $3, $4, $5) RETURNING message_id, created_at',
      [chatId, req.user.userId, text?.trim() || '', fileUrl, fileName]
    );

    const newMessage = {
      id: result.rows[0].message_id,
      senderId: req.user.userId,
      text: text?.trim() || '',
      fileUrl,
      fileName,
      isRead: false,
      timestamp: new Date(result.rows[0].created_at).getTime(),
    };

    // Emit real-time through socket.io
    if (req.io) {
      req.io.emit('new_message', { chatId, message: newMessage });
    }

    res.status(201).json(newMessage);
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/chats/support — Contact platform support
router.post('/support', auth, async (req, res) => {
  try {
    // Find the first admin
    const adminRes = await pool.query('SELECT user_id FROM users WHERE role_id = 4 LIMIT 1');
    if (!adminRes.rows.length) return res.status(404).json({ error: 'Служба поддержки временно недоступна.' });
    
    const adminId = adminRes.rows[0].user_id;
    const userId = req.user.userId;

    if (adminId === userId) return res.status(400).json({ error: 'Вы сами являетесь администратором.' });

    const participants = [userId, adminId].sort((a, b) => a - b);

    // Find existing direct chat with admin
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

    // Create new support chat
    const chatRes = await pool.query(
      "INSERT INTO chats (chat_type) VALUES ('direct') RETURNING chat_id"
    );
    const chatId = chatRes.rows[0].chat_id;

    await pool.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );

    const chat = await buildChat(chatId);
    
    // Auto-message from support
    await pool.query(
      "INSERT INTO messages (chat_id, sender_id, text) VALUES ($1, $2, $3)",
      [chatId, adminId, 'Здравствуйте! Чем мы можем вам помочь?']
    );

    res.status(201).json(chat);
  } catch (err) {
    console.error('Support chat error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/chats/:id/read — mark all messages in chat as read
router.post('/:id/read', auth, async (req, res) => {
  try {
    const chatId = parseInt(req.params.id);
    await pool.query(
      'UPDATE messages SET is_read = TRUE WHERE chat_id = $1 AND sender_id != $2 AND is_read = FALSE',
      [chatId, req.user.userId]
    );
    
    // Notify others that messages were read
    if (req.io) {
      req.io.emit('messages_read', { chatId, readerId: req.user.userId });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
