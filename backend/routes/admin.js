const router = require('express').Router();
const pool = require('../db/pool');
const { auth, adminOnly } = require('../middleware/auth');

// Все маршруты требуют аутентификации + роли admin
router.use(auth, adminOnly);

// ─── GET /api/admin/stats ─────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [usersRes, tasksRes, appsRes, revenueRes, recentTransRes] = await Promise.all([
      pool.query(`
        SELECT r.name as role, COUNT(*) as count
        FROM users u JOIN roles r ON r.role_id = u.role_id
        GROUP BY r.name
      `),
      pool.query(`
        SELECT status, COUNT(*) as count FROM tasks GROUP BY status
      `),
      pool.query('SELECT COUNT(*) as count FROM applications'),
      pool.query(`
        SELECT SUM(ABS(amount)) as total 
        FROM transactions 
        WHERE type = 'commission'
      `),
      pool.query(`
        SELECT t.*, u.name as user_name 
        FROM transactions t 
        JOIN users u ON u.user_id = t.user_id 
        ORDER BY t.created_at DESC 
        LIMIT 10
      `),
    ]);

    const usersByRole = {};
    for (const row of usersRes.rows) usersByRole[row.role] = parseInt(row.count);

    const tasksByStatus = {};
    for (const row of tasksRes.rows) tasksByStatus[row.status] = parseInt(row.count);

    res.json({
      users: usersByRole,
      tasks: tasksByStatus,
      applications: parseInt(appsRes.rows[0].count),
      totalRevenue: parseFloat(revenueRes.rows[0]?.total || 0),
      recentTransactions: recentTransRes.rows.map(t => ({
        id: t.transaction_id,
        userName: t.user_name,
        amount: parseFloat(t.amount),
        type: t.type,
        description: t.description,
        createdAt: t.created_at
      }))
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/admin/users ─────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { role } = req.query;
    let query = `
      SELECT u.user_id as id, u.name, u.email, u.created_at, u.is_blocked as "isBlocked",
             r.name as role,
             s.experience, s.level,
             m.expertise
      FROM users u
      JOIN roles r ON r.role_id = u.role_id
      LEFT JOIN students s ON s.student_id = u.user_id
      LEFT JOIN mentors m ON m.mentor_id = u.user_id
    `;
    const params = [];
    if (role) { query += ' WHERE r.name = $1'; params.push(role); }
    query += ' ORDER BY u.user_id';

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── DELETE /api/admin/users/:id ─────────────────────────────────────────────
router.delete('/users/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Нельзя удалить свой аккаунт.' });
    }

    const check = await pool.query('SELECT user_id FROM users WHERE user_id = $1', [userId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Пользователь не найден.' });

    await pool.query('DELETE FROM users WHERE user_id = $1', [userId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/admin/users/:id/role ─────────────────────────────────────────
router.patch('/users/:id/role', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { role } = req.body;

    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Нельзя изменять собственную роль.' });
    }

    const ROLE_ID = { student: 1, mentor: 2, company: 3, admin: 4 };
    const roleId = ROLE_ID[role];
    if (!roleId) return res.status(400).json({ error: 'Неверная роль.' });

    const check = await pool.query('SELECT role_id FROM users WHERE user_id = $1', [userId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Пользователь не найден.' });

    await pool.query('UPDATE users SET role_id = $1 WHERE user_id = $2', [roleId, userId]);
    res.json({ success: true, userId, role });
  } catch (err) {
    console.error('Admin change role error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/admin/users/:id/block ────────────────────────────────────────
// Body: { isBlocked: boolean }
router.patch('/users/:id/block', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { isBlocked } = req.body;

    if (typeof isBlocked !== 'boolean') {
      return res.status(400).json({ error: 'Параметр isBlocked должен быть boolean.' });
    }
    if (userId === req.user.userId) {
      return res.status(400).json({ error: 'Нельзя заблокировать собственный аккаунт.' });
    }

    const check = await pool.query('SELECT 1 FROM users WHERE user_id = $1', [userId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Пользователь не найден.' });

    await pool.query('UPDATE users SET is_blocked = $1 WHERE user_id = $2', [isBlocked, userId]);
    res.json({ success: true, userId, isBlocked });
  } catch (err) {
    console.error('Admin block user error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/admin/tasks ─────────────────────────────────────────────────────
router.get('/tasks', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.task_id as id, t.title, t.status, t.created_at,
             u.name as company_name,
             tc.name as category_name,
             td.name as difficulty_name,
             t.assigned_to
      FROM tasks t
      JOIN users u ON u.user_id = t.company_id
      LEFT JOIN task_categories tc ON tc.category_id = t.category_id
      LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
      ORDER BY t.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Admin get tasks error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── DELETE /api/admin/tasks/:id ─────────────────────────────────────────────
router.delete('/tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const check = await pool.query('SELECT task_id FROM tasks WHERE task_id = $1', [taskId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });

    await pool.query('DELETE FROM tasks WHERE task_id = $1', [taskId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Admin delete task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/admin/categories ────────────────────────────────────────────────
router.get('/categories', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT category_id as id, name FROM task_categories ORDER BY category_id');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/admin/categories ──────────────────────────────────────────────
router.post('/categories', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Укажите название.' });

    const { rows } = await pool.query(
      'INSERT INTO task_categories (name) VALUES ($1) RETURNING category_id as id, name',
      [name]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Категория уже существует.' });
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── DELETE /api/admin/categories/:id ────────────────────────────────────────
router.delete('/categories/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await pool.query('DELETE FROM task_categories WHERE category_id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
