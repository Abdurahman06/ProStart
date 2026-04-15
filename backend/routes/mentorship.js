const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { createNotification } = require('./notifications');

// GET /api/mentorship/offers - Get offers for current user (as student or mentor)
router.get('/offers', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    // We join users twice to get the "other" person regardless of role
    const { rows } = await pool.query(
      `SELECT o.*, t.title as task_title, 
              CASE WHEN o.student_id = $1 THEN u_mentor.name ELSE u_student.name END as other_name
       FROM mentorship_offers o
       JOIN tasks t ON t.task_id = o.task_id
       LEFT JOIN users u_student ON u_student.user_id = o.student_id
       LEFT JOIN users u_mentor ON u_mentor.user_id = o.mentor_id
       WHERE o.student_id = $1 OR o.mentor_id = $1
       ORDER BY o.created_at DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get offers error details:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/mentorship/offers - Send mentorship offer
router.post('/offers', auth, async (req, res) => {
  try {
    const { taskId, mentorId, studentId, sharePct, description } = req.body;
    const currentUserId = req.user.userId;
    const role = req.user.role;

    if (role !== 'student' && role !== 'mentor') {
       return res.status(403).json({ error: 'Только студенты или менторы могут создавать предложения.' });
    }
    
    // Resolve target IDs based on who is sending
    let finalStudentId, finalMentorId;
    if (role === 'student') {
       finalStudentId = currentUserId;
       finalMentorId = mentorId;
    } else {
       finalStudentId = studentId;
       finalMentorId = currentUserId;
    }

    if (!finalStudentId || !finalMentorId || !taskId) {
       return res.status(400).json({ error: 'Не все обязательные поля заполнены.' });
    }

    // Verify task assignment
    const taskCheck = await pool.query('SELECT title, assigned_to FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (taskCheck.rows[0].assigned_to !== finalStudentId) {
       return res.status(403).json({ error: 'Задача должна быть назначена студенту.' });
    }

    // Verify mentor exists and is mentor (role_id 2)
    const mCheck = await pool.query('SELECT role_id FROM users WHERE user_id = $1', [finalMentorId]);
    if (!mCheck.rows.length || mCheck.rows[0].role_id !== 2) {
       return res.status(400).json({ error: 'Пользователь не является ментором.' });
    }

    // Check for existing pending offer
    const existing = await pool.query(
      'SELECT 1 FROM mentorship_offers WHERE task_id = $1 AND mentor_id = $2 AND student_id = $3 AND status = $4',
      [taskId, finalMentorId, finalStudentId, 'pending']
    );
    if (existing.rows.length) return res.status(400).json({ error: 'Предложение уже на рассмотрении.' });

    const result = await pool.query(
      `INSERT INTO mentorship_offers (task_id, student_id, mentor_id, share_pct, description, status, sender_id)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6)
       RETURNING *`,
      [taskId, finalStudentId, finalMentorId, sharePct || 0, description || '', currentUserId]
    );

    // Fetch current user name for notification
    const meRes = await pool.query('SELECT name FROM users WHERE user_id = $1', [currentUserId]);
    const myName = meRes.rows[0]?.name || 'Пользователь';

    // NOTIFY target user
    const targetUserId = role === 'student' ? finalMentorId : finalStudentId;
    await createNotification(
       targetUserId,
       'Новое предложение по наставничеству',
       `${myName} предлагает сделку по проекту "${taskCheck.rows[0].title}"`,
       'deal',
       '/messenger',
       req.io
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create offer error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// PATCH /api/mentorship/offers/:id/accept - Recipient accepts offer
router.patch('/offers/:id/accept', auth, async (req, res) => {
  try {
    const offerId = parseInt(req.params.id);
    const userId = req.user.userId;

    const offerRes = await pool.query(
      'SELECT o.*, t.title as task_title FROM mentorship_offers o JOIN tasks t ON t.task_id = o.task_id WHERE o.offer_id = $1', 
      [offerId]
    );
    if (!offerRes.rows.length) return res.status(404).json({ error: 'Предложение не найдено.' });
    const offer = offerRes.rows[0];

    if (offer.status !== 'pending') return res.status(400).json({ error: 'Предложение уже обработано.' });
    
    if (offer.sender_id === userId) {
       return res.status(403).json({ error: 'Вы не можете принять собственное предложение.' });
    }

    // Update task
    await pool.query(
      'UPDATE tasks SET mentor_id = $1, mentor_share_pct = $2, status = \'Assigned\' WHERE task_id = $3',
      [offer.mentor_id, offer.share_pct, offer.task_id]
    );

    await pool.query("UPDATE mentorship_offers SET status = 'accepted' WHERE offer_id = $1", [offerId]);
    await pool.query(
      "UPDATE mentorship_offers SET status = 'rejected' WHERE task_id = $1 AND offer_id != $2 AND status = 'pending'",
      [offer.task_id, offerId]
    );

    // Fetch current user name for notification
    const meRes = await pool.query('SELECT name FROM users WHERE user_id = $1', [userId]);
    const myName = meRes.rows[0]?.name || 'Пользователь';

    // NOTIFY SENDER
    await createNotification(
      offer.sender_id,
      'Сделка принята!',
      `${myName} принял ваше предложение по проекту "${offer.task_title}"`,
      'deal',
      '/messenger',
      req.io
    );

    res.json({ success: true, taskId: offer.task_id });
  } catch (err) {
    console.error('Accept offer error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// PATCH /api/mentorship/offers/:id/reject - Recipient rejects offer
router.patch('/offers/:id/reject', auth, async (req, res) => {
  try {
    const offerId = parseInt(req.params.id);
    const userId = req.user.userId;

    const offerRes = await pool.query(
      'SELECT o.*, t.title as task_title FROM mentorship_offers o JOIN tasks t ON t.task_id = o.task_id WHERE o.offer_id = $1', 
      [offerId]
    );
    if (!offerRes.rows.length) return res.status(404).json({ error: 'Предложение не найдено.' });
    const offer = offerRes.rows[0];

    if (offer.mentor_id !== userId && offer.student_id !== userId) {
      return res.status(403).json({ error: 'Нет прав доступа.' });
    }

    await pool.query("UPDATE mentorship_offers SET status = 'rejected' WHERE offer_id = $1", [offerId]);

    // NOTIFY THE OTHER PARTY
    const otherId = offer.sender_id === userId 
       ? (offer.student_id === userId ? offer.mentor_id : offer.student_id)
       : offer.sender_id;

    // Fetch current user name for notification
    const meRes = await pool.query('SELECT name FROM users WHERE user_id = $1', [userId]);
    const myName = meRes.rows[0]?.name || 'Пользователь';

    await createNotification(
       otherId,
       'Предложение отклонено',
       `${myName} отклонил предложение по проекту "${offer.task_title}"`,
       'info',
       '/messenger',
       req.io
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Reject offer error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
