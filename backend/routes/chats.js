const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { onSupportMessage, adminCanInvestigateChat } = require('./support');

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
//   - Regular user: chats they participate in.
//   - Admin: only their own participation chats (support chats they handle,
//     plus any direct chats).
//   - Admin with `?investigate=N`: ONLY the chat of ticket N + chats of the
//     related task. Other admin chats are excluded so the sidebar stays
//     focused on the investigation.
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const isAdmin = req.user.role === 'admin';
    const investigateParam = isAdmin && req.query.investigate ? parseInt(req.query.investigate) : null;

    const chatIds = new Set();

    if (Number.isInteger(investigateParam)) {
      // Narrow investigation: only the ticket chat + related-task chats.
      const tk = await pool.query(
        `SELECT t.chat_id, t.related_task_id
           FROM support_tickets t
          WHERE t.ticket_id = $1 AND t.assigned_admin_id = $2 AND t.status <> 'closed'`,
        [investigateParam, userId]
      );
      if (tk.rows.length) {
        if (tk.rows[0].chat_id) chatIds.add(tk.rows[0].chat_id);
        if (tk.rows[0].related_task_id) {
          const inv = await pool.query(
            `SELECT chat_id FROM chats WHERE task_id = $1`,
            [tk.rows[0].related_task_id]
          );
          inv.rows.forEach(r => chatIds.add(r.chat_id));
        }
      }
    } else {
      // Default: chats where the user is a participant.
      const own = await pool.query(
        `SELECT DISTINCT c.chat_id
           FROM chats c
           JOIN chat_participants cp ON cp.chat_id = c.chat_id
          WHERE cp.user_id = $1
          ORDER BY c.chat_id DESC`,
        [userId]
      );
      own.rows.forEach(r => chatIds.add(r.chat_id));
    }

    const chats = await Promise.all([...chatIds].map(id => buildChat(id)));
    res.json(chats.filter(Boolean));
  } catch (err) {
    console.error('Get chats error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// Deterministic advisory-lock key from two user ids (order-independent).
function pairLockKey(a, b) {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return lo * 100000 + hi;
}

// POST /api/chats/task/:taskId — find or create task chat (race-safe)
router.post('/task/:taskId', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    const taskId = parseInt(req.params.taskId);
    const { targetUserId } = req.body;
    const userId = req.user.userId;

    const taskRes = await client.query('SELECT company_id, assigned_to FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskRes.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });

    const companyId = taskRes.rows[0].company_id;
    const assignedTo = taskRes.rows[0].assigned_to;

    let otherId = targetUserId ? parseInt(targetUserId) : null;
    if (!otherId || isNaN(otherId)) {
      if (req.user.role === 'student') {
        otherId = companyId; // student writing to company
      } else {
        return res.status(400).json({ error: 'Укажите собеседника (targetUserId).' });
      }
    }

    if (otherId === userId) {
      return res.status(400).json({ error: 'Нельзя создать чат с самим собой.' });
    }

    const participants = [Number(userId), Number(otherId)].sort((a, b) => a - b);
    if (isNaN(participants[0]) || isNaN(participants[1])) {
      return res.status(400).json({ error: 'Некорректные идентификаторы участников.' });
    }

    // Serialize concurrent creation for the same (task, pair).
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', [taskId, pairLockKey(participants[0], participants[1])]);

    // Re-check existing chat under the lock
    const existing = await client.query(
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
      await client.query('COMMIT');
      const chat = await buildChat(existing.rows[0].chat_id);
      return res.json(chat);
    }

    // No chat yet. Students cannot initiate a task chat with the company
    // unless they have already been assigned as the executor for this task.
    if (req.user.role === 'student' && assignedTo !== userId) {
      await client.query('COMMIT');
      return res.status(403).json({ error: 'Дождитесь ответа заказчика на ваш отклик.' });
    }

    // Create new chat + participants atomically
    const chatRes = await client.query(
      'INSERT INTO chats (task_id, chat_type) VALUES ($1, $2) RETURNING chat_id',
      [taskId, 'task']
    );
    const chatId = chatRes.rows[0].chat_id;

    await client.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );
    await client.query('COMMIT');

    const chat = await buildChat(chatId);
    res.status(201).json(chat);
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('[CHAT] task chat error:', { message: err.message, code: err.code, taskId: req.params.taskId, userId: req.user?.userId });
    res.status(500).json({ error: 'Ошибка сервера при создании чата.' });
  } finally {
    client.release();
  }
});

// POST /api/chats/direct/:userId — find or create direct chat (race-safe)
router.post('/direct/:userId', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    const otherUserId = parseInt(req.params.userId);
    const userId = req.user.userId;
    const participants = [userId, otherUserId].sort((a, b) => a - b);

    await client.query('BEGIN');
    // task_id = 0 namespace for direct chats
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', [0, pairLockKey(participants[0], participants[1])]);

    // Find existing direct chat under lock
    const existing = await client.query(
      `SELECT c.chat_id FROM chats c
       WHERE c.task_id IS NULL
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $1)
       AND EXISTS (SELECT 1 FROM chat_participants WHERE chat_id = c.chat_id AND user_id = $2)
       AND (SELECT COUNT(*) FROM chat_participants WHERE chat_id = c.chat_id) = 2`,
      [participants[0], participants[1]]
    );

    if (existing.rows.length) {
      await client.query('COMMIT');
      const chat = await buildChat(existing.rows[0].chat_id);
      return res.json(chat);
    }

    // Prevent students from initiating direct chats with companies
    if (req.user.role === 'student') {
      const otherUser = await client.query('SELECT role_id FROM users WHERE user_id = $1', [otherUserId]);
      if (otherUser.rows[0]?.role_id === 3) {
        await client.query('COMMIT');
        return res.status(403).json({ error: 'Вы не можете начать чат с компанией напрямую. Дождитесь отклика по задаче.' });
      }
    }

    // Create new direct chat + participants atomically
    const chatRes = await client.query(
      "INSERT INTO chats (chat_type) VALUES ('direct') RETURNING chat_id"
    );
    const chatId = chatRes.rows[0].chat_id;

    await client.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, participants[0], participants[1]]
    );
    await client.query('COMMIT');

    const chat = await buildChat(chatId);
    res.status(201).json(chat);
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('Direct chat error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  } finally {
    client.release();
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

    // Admins are NOT allowed to write into chats they don't participate in.
    // Investigation is read-only. They can still write into their own support
    // chats and any direct chats they participate in.
    if (!check.rows.length) {
      return res.status(403).json({ error: 'Вы не участник этого чата.' });
    }

    // If this is a support chat and ticket is closed, block writes from the user
    // (admin can still write — e.g. to leave a final note before reopening).
    if (req.user.role !== 'admin') {
      const support = await pool.query('SELECT status FROM support_tickets WHERE chat_id = $1', [chatId]);
      if (support.rows.length && support.rows[0].status === 'closed') {
        return res.status(403).json({ error: 'Тикет закрыт. Создайте новое обращение в раздел «Поддержка».' });
      }
    }

    // Students cannot message the company in a task-chat until the company
    // has replied to their application first. Exception: student is the
    // assigned executor for the task (then the working chat is always open).
    if (req.user.role === 'student') {
      const chatInfo = await pool.query(
        'SELECT task_id FROM chats WHERE chat_id = $1',
        [chatId]
      );
      const taskId = chatInfo.rows[0]?.task_id;
      if (taskId) {
        const taskRes = await pool.query(
          'SELECT company_id, assigned_to FROM tasks WHERE task_id = $1',
          [taskId]
        );
        const task = taskRes.rows[0];
        const isAssigned = task && task.assigned_to === req.user.userId;
        if (task && !isAssigned) {
          const hasCompanyMsg = await pool.query(
            'SELECT 1 FROM messages WHERE chat_id = $1 AND sender_id = $2 LIMIT 1',
            [chatId, task.company_id]
          );
          if (!hasCompanyMsg.rows.length) {
            return res.status(403).json({ error: 'Дождитесь ответа заказчика на ваш отклик.' });
          }
        }
      }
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

    // Update support ticket state (first_response_at, status flips). Best-effort.
    onSupportMessage(chatId, req.user.userId).catch(() => {});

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
