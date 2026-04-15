const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// GET /api/notifications - Get all notifications for current user
router.get('/', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT notification_id as id, title, message, type, link, is_read as "isRead", created_at as "createdAt" FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [req.user.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// PATCH /api/notifications/:id/read - Mark notification as read
router.patch('/:id/read', auth, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2',
      [parseInt(req.params.id), req.user.userId]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Read notification error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// DELETE /api/notifications/all - Clear all notifications
router.delete('/all', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM notifications WHERE user_id = $1', [req.user.userId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Clear notifications error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// Helper for other routes to trigger notifications
async function createNotification(userId, title, message, type = 'info', link = null, io = null) {
  try {
    const { rows } = await pool.query(
      'INSERT INTO notifications (user_id, title, message, type, link) VALUES ($1, $2, $3, $4, $5) RETURNING notification_id as id, created_at as "createdAt"',
      [userId, title, message, type, link]
    );
    
    const notification = {
        id: rows[0].id,
        title,
        message,
        type,
        link,
        isRead: false,
        createdAt: rows[0].createdAt
    };

    if (io) {
      io.to(userId.toString()).emit('new_notification', notification);
    }
    return notification;
  } catch (err) {
    console.error('Create notification error helper:', err);
  }
}

module.exports = {
  router,
  createNotification
};
