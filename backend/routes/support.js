// Support tickets — thin layer on top of existing chats.
//   - User opens a ticket (subject + category + priority + first message).
//   - Backend creates a `chats(chat_type='support')` row, adds participants
//     (user + chosen admin via round-robin), creates a `support_tickets` row,
//     posts the user's first message and emits Socket.IO notifications.
//   - When an admin replies inside the support chat, hooks in chats.js update
//     `first_response_at` and bump status from 'open' to 'in_progress'.

const router = require('express').Router();
const pool = require('../db/pool');
const { auth, adminOnly } = require('../middleware/auth');

const CATEGORIES = ['account', 'payment', 'task', 'technical', 'other'];
const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const STATUSES   = ['open', 'in_progress', 'awaiting_user', 'closed'];

// Pick the admin who currently has the fewest non-closed tickets.
// Falls back to any admin if round-robin returns nothing.
async function pickAdminForNewTicket(client) {
  const r = await client.query(`
    SELECT u.user_id,
           COALESCE(COUNT(t.ticket_id) FILTER (WHERE t.status <> 'closed'), 0) AS active_count
      FROM users u
      JOIN roles r ON r.role_id = u.role_id AND r.name = 'admin'
      LEFT JOIN support_tickets t ON t.assigned_admin_id = u.user_id
     WHERE COALESCE(u.is_blocked, FALSE) = FALSE
     GROUP BY u.user_id
     ORDER BY active_count ASC, u.user_id ASC
     LIMIT 1
  `);
  return r.rows[0]?.user_id || null;
}

function rowToTicket(r) {
  return {
    id: r.ticket_id,
    userId: r.user_id,
    chatId: r.chat_id,
    subject: r.subject,
    category: r.category,
    priority: r.priority,
    status: r.status,
    assignedAdminId: r.assigned_admin_id,
    relatedTaskId: r.related_task_id || null,
    createdAt: r.created_at,
    firstResponseAt: r.first_response_at,
    closedAt: r.closed_at,
    // joined fields when present
    userName: r.user_name || null,
    userEmail: r.user_email || null,
    adminName: r.admin_name || null,
    relatedTaskTitle: r.related_task_title || null,
    unreadFromUser: r.unread_from_user != null ? Number(r.unread_from_user) : null,
    unreadFromAdmin: r.unread_from_admin != null ? Number(r.unread_from_admin) : null,
  };
}

// User must be a participant of the task in some role (applicant, assignee, owner, mentor)
async function userIsRelatedToTask(client, userId, taskId) {
  const r = await client.query(
    `SELECT 1
       FROM tasks t
       LEFT JOIN applications a
         ON a.task_id = t.task_id AND a.student_id = $1
      WHERE t.task_id = $2
        AND (t.company_id = $1 OR t.assigned_to = $1 OR t.mentor_id = $1 OR a.application_id IS NOT NULL)
      LIMIT 1`,
    [userId, taskId]
  );
  return !!r.rows.length;
}

// ─── POST /api/support  — create a ticket ────────────────────────────────────
// Body: { subject, category, priority, message }
router.post('/', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.userId;
    let { subject, category, priority, message, relatedTaskId } = req.body || {};
    subject = (subject || '').trim();
    category = (category || 'other').trim();
    priority = (priority || 'normal').trim();
    message  = (message  || '').trim();
    relatedTaskId = relatedTaskId ? parseInt(relatedTaskId) : null;
    if (Number.isNaN(relatedTaskId)) relatedTaskId = null;

    if (subject.length < 3 || subject.length > 200) {
      return res.status(400).json({ error: 'Тема должна быть от 3 до 200 символов.' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Недопустимая категория.' });
    }
    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Недопустимый приоритет.' });
    }
    if (message.length < 1 || message.length > 4000) {
      return res.status(400).json({ error: 'Сообщение должно быть от 1 до 4000 символов.' });
    }

    // Limit: max 3 non-closed tickets per user
    const openCount = await client.query(
      "SELECT COUNT(*)::int AS count FROM support_tickets WHERE user_id = $1 AND status <> 'closed'",
      [userId]
    );
    if (openCount.rows[0].count >= 3) {
      return res.status(429).json({ error: 'У вас уже 3 открытых обращения. Дождитесь ответа или закройте одно из них, прежде чем создавать новое.' });
    }

    // Validate user is related to task
    if (relatedTaskId) {
      const ok = await userIsRelatedToTask(client, userId, relatedTaskId);
      if (!ok) {
        return res.status(403).json({ error: 'Вы не участвуете в этой задаче.' });
      }
    }

    await client.query('BEGIN');

    const adminId = await pickAdminForNewTicket(client);
    if (!adminId) {
      await client.query('ROLLBACK');
      return res.status(503).json({ error: 'Служба поддержки временно недоступна.' });
    }
    if (adminId === userId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Администратор не может писать сам себе.' });
    }

    // Create chat + participants
    const chatRes = await client.query(
      "INSERT INTO chats (chat_type) VALUES ('support') RETURNING chat_id"
    );
    const chatId = chatRes.rows[0].chat_id;

    const sorted = [userId, adminId].sort((a, b) => a - b);
    await client.query(
      'INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2), ($1, $3)',
      [chatId, sorted[0], sorted[1]]
    );

    // Create ticket
    const tRes = await client.query(
      `INSERT INTO support_tickets (user_id, chat_id, subject, category, priority, assigned_admin_id, related_task_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, chatId, subject, category, priority, adminId, relatedTaskId]
    );

    // Post the user's first message inside the chat
    const msgRes = await client.query(
      `INSERT INTO messages (chat_id, sender_id, text)
       VALUES ($1, $2, $3) RETURNING message_id, created_at`,
      [chatId, userId, message]
    );

    await client.query('COMMIT');

    // Real-time notifications (best-effort, outside the transaction)
    if (req.io) {
      req.io.to(adminId.toString()).emit('support_ticket_created', {
        ticketId: tRes.rows[0].ticket_id,
        chatId,
        subject,
        category,
        priority,
        userId,
      });
      req.io.emit('new_message', {
        chatId,
        message: {
          id: msgRes.rows[0].message_id,
          senderId: userId,
          text: message,
          fileUrl: null,
          fileName: null,
          isRead: false,
          timestamp: new Date(msgRes.rows[0].created_at).getTime(),
        }
      });
    }

    res.status(201).json(rowToTicket(tRes.rows[0]));
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('Create support ticket error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  } finally {
    client.release();
  }
});

// ─── GET /api/support/me  — current user's tickets ───────────────────────────
router.get('/me', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.*,
              ua.name AS admin_name,
              tk.title AS related_task_title,
              (SELECT COUNT(*)::int FROM messages m
                 WHERE m.chat_id = t.chat_id AND m.is_read = FALSE
                   AND m.sender_id <> $1) AS unread_from_admin
         FROM support_tickets t
         LEFT JOIN users ua ON ua.user_id = t.assigned_admin_id
         LEFT JOIN tasks tk ON tk.task_id = t.related_task_id
        WHERE t.user_id = $1
        ORDER BY t.created_at DESC`,
      [req.user.userId]
    );
    res.json(rows.map(rowToTicket));
  } catch (err) {
    console.error('Get my support tickets error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/support  — admin: all tickets, filter by status ────────────────
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { status, mine } = req.query;
    const params = [];
    const conds = [];
    if (status && STATUSES.includes(status)) { params.push(status); conds.push(`t.status = $${params.length}`); }
    if (mine === '1' || mine === 'true') { params.push(req.user.userId); conds.push(`t.assigned_admin_id = $${params.length}`); }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT t.*,
              uu.name  AS user_name,  uu.email AS user_email,
              ua.name  AS admin_name,
              tk.title AS related_task_title,
              (SELECT COUNT(*)::int FROM messages m
                 WHERE m.chat_id = t.chat_id AND m.is_read = FALSE
                   AND m.sender_id = t.user_id) AS unread_from_user
         FROM support_tickets t
         JOIN users uu ON uu.user_id = t.user_id
         LEFT JOIN users ua ON ua.user_id = t.assigned_admin_id
         LEFT JOIN tasks tk ON tk.task_id = t.related_task_id
        ${where}
        ORDER BY
          CASE t.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1
                       WHEN 'awaiting_user' THEN 2 ELSE 3 END,
          t.priority DESC,
          t.created_at DESC`,
      params
    );
    res.json(rows.map(rowToTicket));
  } catch (err) {
    console.error('Admin get tickets error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/support/:id/assign  — admin takes the ticket ────────────────
router.patch('/:id/assign', auth, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const adminId = req.user.userId;

    const cur = await pool.query('SELECT chat_id, assigned_admin_id FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });
    const { chat_id, assigned_admin_id } = cur.rows[0];

    if (assigned_admin_id !== adminId) {
      // Move admin participant: remove old admin (if any), add the new one (if not already a participant)
      if (assigned_admin_id) {
        await pool.query('DELETE FROM chat_participants WHERE chat_id = $1 AND user_id = $2', [chat_id, assigned_admin_id]);
      }
      const exists = await pool.query('SELECT 1 FROM chat_participants WHERE chat_id = $1 AND user_id = $2', [chat_id, adminId]);
      if (!exists.rows.length) {
        await pool.query('INSERT INTO chat_participants (chat_id, user_id) VALUES ($1, $2)', [chat_id, adminId]);
      }
    }

    const upd = await pool.query(
      'UPDATE support_tickets SET assigned_admin_id = $1 WHERE ticket_id = $2 RETURNING *',
      [adminId, id]
    );
    res.json(rowToTicket(upd.rows[0]));
  } catch (err) {
    console.error('Assign ticket error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/support/:id/resolve  — user closes their own ticket ────────
router.patch('/:id/resolve', auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = req.user.userId;
    const cur = await pool.query('SELECT user_id, status FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });
    if (cur.rows[0].user_id !== userId) return res.status(403).json({ error: 'Это не ваш тикет.' });
    if (cur.rows[0].status === 'closed') return res.status(400).json({ error: 'Тикет уже закрыт.' });

    const upd = await pool.query(
      "UPDATE support_tickets SET status = 'closed', closed_at = COALESCE(closed_at, NOW()) WHERE ticket_id = $1 RETURNING *",
      [id]
    );
    res.json(rowToTicket(upd.rows[0]));
  } catch (err) {
    console.error('User resolve ticket error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/support/:id/related-task  — admin attaches a task to ticket
// Body: { relatedTaskId: number | null }  — null detaches.
// Validates that the ticket creator actually participates in the task.
router.patch('/:id/related-task', auth, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = parseInt(req.params.id);
    let { relatedTaskId } = req.body || {};
    relatedTaskId = relatedTaskId ? parseInt(relatedTaskId) : null;
    if (relatedTaskId !== null && Number.isNaN(relatedTaskId)) {
      return res.status(400).json({ error: 'Неверный идентификатор задачи.' });
    }

    const cur = await client.query('SELECT user_id FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });
    const ticketAuthorId = cur.rows[0].user_id;

    if (relatedTaskId !== null) {
      const ok = await userIsRelatedToTask(client, ticketAuthorId, relatedTaskId);
      if (!ok) return res.status(400).json({ error: 'Автор тикета не участвует в этой задаче.' });
    }

    const upd = await client.query(
      'UPDATE support_tickets SET related_task_id = $1 WHERE ticket_id = $2 RETURNING *',
      [relatedTaskId, id]
    );
    res.json(rowToTicket(upd.rows[0]));
  } catch (err) {
    console.error('Attach related task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  } finally {
    client.release();
  }
});

// ─── GET /api/support/:id/candidate-tasks  — tasks the ticket author participates in
router.get('/:id/candidate-tasks', auth, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const cur = await pool.query('SELECT user_id FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });
    const uid = cur.rows[0].user_id;

    const { rows } = await pool.query(
      `SELECT DISTINCT t.task_id AS id, t.title, t.status, u.name AS company_name
         FROM tasks t
         JOIN users u ON u.user_id = t.company_id
         LEFT JOIN applications a ON a.task_id = t.task_id AND a.student_id = $1
        WHERE t.company_id = $1
           OR t.assigned_to = $1
           OR t.mentor_id = $1
           OR a.student_id = $1
        ORDER BY t.task_id DESC
        LIMIT 50`,
      [uid]
    );
    res.json(rows.map(r => ({ id: r.id, title: r.title, status: r.status, companyName: r.company_name })));
  } catch (err) {
    console.error('Candidate tasks error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/support/:id/status  — admin changes status ──────────────────
// Body: { status }
router.patch('/:id/status', auth, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body || {};
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Недопустимый статус.' });

    const cur = await pool.query('SELECT * FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!cur.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });

    const upd = await pool.query(
      status === 'closed'
        ? `UPDATE support_tickets
              SET status = $1,
                  closed_at = COALESCE(closed_at, NOW())
            WHERE ticket_id = $2
            RETURNING *`
        : `UPDATE support_tickets
              SET status = $1,
                  closed_at = NULL
            WHERE ticket_id = $2
            RETURNING *`,
      [status, id]
    );
    res.json(rowToTicket(upd.rows[0]));
  } catch (err) {
    console.error('Change ticket status error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── Hook helper used from chats.js after a new message is inserted ─────────
// On first reply from an admin: set first_response_at + flip 'open' → 'in_progress'.
// On reply from user when ticket was 'awaiting_user': flip back to 'in_progress'.
async function onSupportMessage(chatId, senderId) {
  const t = await pool.query('SELECT ticket_id, user_id, status, first_response_at FROM support_tickets WHERE chat_id = $1', [chatId]);
  if (!t.rows.length) return; // not a support chat
  const tk = t.rows[0];
  if (tk.status === 'closed') return; // ignore — closed tickets are read-only-ish

  if (senderId !== tk.user_id) {
    // admin replied
    if (!tk.first_response_at || tk.status === 'open') {
      await pool.query(
        `UPDATE support_tickets
            SET first_response_at = COALESCE(first_response_at, NOW()),
                status = CASE WHEN status = 'open' THEN 'in_progress' ELSE status END
          WHERE ticket_id = $1`,
        [tk.ticket_id]
      );
    }
  } else {
    // user replied
    if (tk.status === 'awaiting_user') {
      await pool.query("UPDATE support_tickets SET status = 'in_progress' WHERE ticket_id = $1", [tk.ticket_id]);
    }
  }
}

// ─── GET /api/support/:id/related-chats  — admin investigation ──────────────
// Returns the task chats related to ticket.related_task_id, plus participants info.
// Access: only the admin assigned to this ticket; only while ticket is not closed.
router.get('/:id/related-chats', auth, adminOnly, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const t = await pool.query('SELECT * FROM support_tickets WHERE ticket_id = $1', [id]);
    if (!t.rows.length) return res.status(404).json({ error: 'Тикет не найден.' });
    const ticket = t.rows[0];

    if (ticket.assigned_admin_id !== req.user.userId) {
      return res.status(403).json({ error: 'Тикет не назначен на вас.' });
    }
    if (ticket.status === 'closed') {
      return res.status(403).json({ error: 'Тикет закрыт — доступ к переписке сторон закрыт.' });
    }
    if (!ticket.related_task_id) return res.json([]);

    const { rows } = await pool.query(
      `SELECT c.chat_id      AS "chatId",
              c.task_id      AS "taskId",
              c.chat_type    AS "chatType",
              tk.title       AS "taskTitle",
              json_agg(json_build_object('id', u.user_id, 'name', u.name, 'role', r.name)) AS "participants",
              (SELECT COUNT(*)::int FROM messages m WHERE m.chat_id = c.chat_id) AS "messageCount"
         FROM chats c
         JOIN tasks tk ON tk.task_id = c.task_id
         JOIN chat_participants cp ON cp.chat_id = c.chat_id
         JOIN users u ON u.user_id = cp.user_id
         JOIN roles r ON r.role_id = u.role_id
        WHERE c.task_id = $1
        GROUP BY c.chat_id, tk.title
        ORDER BY c.chat_id`,
      [ticket.related_task_id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Related chats error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// Read-only access check: returns true if admin is allowed to read messages
// of `chatId` because of an active ticket they are assigned to.
async function adminCanInvestigateChat(adminUserId, chatId) {
  const r = await pool.query(
    `SELECT 1 FROM support_tickets t
       JOIN chats c ON c.task_id = t.related_task_id
      WHERE t.assigned_admin_id = $1
        AND t.status <> 'closed'
        AND c.chat_id = $2
      LIMIT 1`,
    [adminUserId, chatId]
  );
  return !!r.rows.length;
}

module.exports = router;
module.exports.onSupportMessage = onSupportMessage;
module.exports.adminCanInvestigateChat = adminCanInvestigateChat;
module.exports.CATEGORIES = CATEGORIES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
