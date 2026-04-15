const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { createNotification } = require('./notifications');

// ─── GET /api/reviews/user/:userId ───────────────────────────
// Get all reviews for a specific user
router.get('/user/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { rows } = await pool.query(
      `SELECT r.review_id as id, r.task_id as "taskId", r.reviewer_id as "reviewerId",
              r.target_id as "targetId", r.rating, r.comment, r.created_at as "createdAt",
              u.name as "reviewerName", u.avatar_url as "reviewerAvatar",
              t.title as "taskTitle"
       FROM reviews r
       JOIN users u ON u.user_id = r.reviewer_id
       LEFT JOIN tasks t ON t.task_id = r.task_id
       WHERE r.target_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get reviews error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/reviews/stats/:userId ──────────────────────────
// Get average rating and count for a user
router.get('/stats/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int as count, COALESCE(AVG(rating), 0)::numeric(3,2) as average
       FROM reviews WHERE target_id = $1`,
      [userId]
    );
    res.json({ count: rows[0].count, average: parseFloat(rows[0].average) });
  } catch (err) {
    console.error('Get review stats error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/reviews ───────────────────────────────────────
// Leave a review after a task is completed
router.post('/', auth, async (req, res) => {
  try {
    const { taskId, targetId, rating, comment } = req.body;
    const reviewerId = req.user.userId;

    if (!taskId || !targetId || !rating) {
      return res.status(400).json({ error: 'Укажите задачу, получателя и оценку.' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Оценка должна быть от 1 до 5.' });
    }
    if (reviewerId === targetId) {
      return res.status(400).json({ error: 'Нельзя оставить отзыв самому себе.' });
    }

    // Check task is completed
    const taskCheck = await pool.query(
      'SELECT status, company_id, assigned_to FROM tasks WHERE task_id = $1',
      [taskId]
    );
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (taskCheck.rows[0].status !== 'Completed') {
      return res.status(400).json({ error: 'Отзыв можно оставить только после завершения задачи.' });
    }

    // Check reviewer is involved in the task
    const t = taskCheck.rows[0];
    const isCompany = t.company_id === reviewerId;
    const isStudent = t.assigned_to === reviewerId;
    
    let isMentor = false;
    // Also check for accepted mentorship offer
    const mentorCheck = await pool.query(
      'SELECT 1 FROM mentorship_offers WHERE task_id = $1 AND mentor_id = $2 AND status = \'Accepted\'',
      [taskId, reviewerId]
    );
    if (mentorCheck.rows.length) isMentor = true;

    // A student can also review the mentor if there was a mentorship
    const mentorForThisTask = await pool.query(
      'SELECT mentor_id FROM mentorship_offers WHERE task_id = $1 AND status = \'Accepted\' LIMIT 1',
      [taskId]
    );
    const mentorshipParticipant = mentorForThisTask.rows.length && (reviewerId === t.assigned_to && targetId === mentorForThisTask.rows[0].mentor_id);

    if (!isCompany && !isStudent && !isMentor && !mentorshipParticipant) {
      return res.status(403).json({ error: 'Вы не участник этой задачи.' });
    }

    // Check no duplicate review
    const existing = await pool.query(
      'SELECT 1 FROM reviews WHERE task_id = $1 AND reviewer_id = $2',
      [taskId, reviewerId]
    );
    if (existing.rows.length) {
      return res.status(400).json({ error: 'Вы уже оставили отзыв по этой задаче.' });
    }

     const { rows } = await pool.query(
       `INSERT INTO reviews (task_id, reviewer_id, target_id, rating, comment)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING review_id as id, created_at as "createdAt"`,
       [taskId, reviewerId, targetId, rating, comment || '']
     );
 
     // NOTIFY TARGET
     const taskTitleRes = await pool.query('SELECT title FROM tasks WHERE task_id = $1', [taskId]);
     const tTitle = taskTitleRes.rows[0]?.title || 'задаче';
     
     await createNotification(
       targetId,
       'Новый отзыв! ⭐',
       `Пользователь ${req.user.name} оставил вам отзыв по задаче "${tTitle}".`,
       'review',
       '/profile',
       req.io
     );

    res.status(201).json({
      id: rows[0].id,
      taskId, reviewerId, targetId, rating,
      comment: comment || '',
      createdAt: rows[0].createdAt,
    });
  } catch (err) {
    console.error('Create review error:', err);
    if (err.code === '23505') return res.status(400).json({ error: 'Вы уже оставили отзыв.' });
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
