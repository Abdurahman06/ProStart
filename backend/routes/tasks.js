const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const Groq = require('groq-sdk');

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function buildTask(row) {
  const task = {
    id: row.task_id,
    title: row.title,
    description: row.description,
    companyId: row.company_id,
    companyName: row.company_name,
    categoryId: row.category_id,
    categoryName: row.category_name || null,
    difficultyId: row.difficulty_id,
    difficultyName: row.difficulty_name || null,
    status: row.status,
    assignedTo: row.assigned_to,
    createdAt: row.created_at,
  };

  const appRes = await pool.query(
    `SELECT a.student_id as "userId", a.about_me as "aboutMe", a.approach, a.applied_at as "appliedAt"
     FROM applications a WHERE a.task_id = $1`,
    [row.task_id]
  );
  task.applicants = appRes.rows.map(a => ({
    userId: a.userId,
    aboutMe: a.aboutMe || '',
    approach: a.approach || '',
    appliedAt: new Date(a.appliedAt).getTime(),
  }));

  return task;
}

// Обновить ранг студента по опыту
async function updateStudentRank(studentId) {
  const expRes = await pool.query('SELECT experience FROM students WHERE student_id = $1', [studentId]);
  if (!expRes.rows.length) return;
  const exp = expRes.rows[0].experience;

  const rankRes = await pool.query(
    'SELECT name FROM ranks WHERE min_experience <= $1 ORDER BY min_experience DESC LIMIT 1',
    [exp]
  );
  if (!rankRes.rows.length) return;
  const newLevel = rankRes.rows[0].name;

  await pool.query('UPDATE students SET level = $1 WHERE student_id = $2', [newLevel, studentId]);
}

// ─── GET /api/tasks/categories ───────────────────────────────────────────────
router.get('/categories', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT category_id as id, name FROM task_categories ORDER BY category_id');
    res.json(rows);
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/tasks/difficulties ─────────────────────────────────────────────
router.get('/difficulties', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT difficulty_id as id, name FROM task_difficulties ORDER BY difficulty_id');
    res.json(rows);
  } catch (err) {
    console.error('Get difficulties error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/suggest-difficulty ──────────────────────────────────────
router.post('/suggest-difficulty', auth, async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Укажите название и описание задачи.' });
    }

    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const message = await client.chat.completions.create({
      model: 'llama3-8b-8192',
      max_tokens: 256,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Ты помощник платформы ProStart — биржи задач для студентов 18–24 лет.
Оцени сложность задачи по названию и описанию.

Уровни сложности (строго один из четырёх):
- Легчайший (id: 1): простые задачи, 1–3 часа, без специальных навыков
- Легкий (id: 2): понятные задачи, 3–8 часов, базовые знания
- Средний (id: 3): требуют планирования, 8–24 часа, средний уровень
- Сложный (id: 4): комплексные задачи, 24+ часа, продвинутые навыки

Учитывай что исполнители — студенты начального/среднего уровня. Не завышай сложность.
Отвечай строго в JSON: {"difficultyId": <1-4>, "difficultyName": "<название>", "reason": "<1 предложение почему>"}`,
        },
        {
          role: 'user',
          content: `Название: ${title}\nОписание: ${description}`,
        },
      ],
    });

    const text = message.choices[0].message.content.trim();
    const result = JSON.parse(text);

    // Validate
    if (![1, 2, 3, 4].includes(result.difficultyId)) {
      throw new Error('Invalid difficultyId from AI');
    }

    res.json(result);
  } catch (err) {
    console.error('Suggest difficulty error:', err);
    // Fallback to Легкий if AI fails
    res.json({ difficultyId: 2, difficultyName: 'Легкий', reason: 'Не удалось определить автоматически.' });
  }
});

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, difficulty, status } = req.query;
    let query = `
      SELECT t.*, u.name as company_name,
             tc.name as category_name,
             td.name as difficulty_name
      FROM tasks t
      JOIN companies c ON c.company_id = t.company_id
      JOIN users u ON u.user_id = c.company_id
      LEFT JOIN task_categories tc ON tc.category_id = t.category_id
      LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
    `;
    const params = [];
    const conditions = [];

    if (category) { conditions.push(`t.category_id = $${params.length + 1}`); params.push(parseInt(category)); }
    if (difficulty) { conditions.push(`t.difficulty_id = $${params.length + 1}`); params.push(parseInt(difficulty)); }
    if (status) { conditions.push(`t.status = $${params.length + 1}`); params.push(status); }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY t.created_at DESC';

    const { rows } = await pool.query(query, params);
    const tasks = await Promise.all(rows.map(buildTask));
    res.json(tasks);
  } catch (err) {
    console.error('Get tasks error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── GET /api/tasks/:id ───────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.*, u.name as company_name,
              tc.name as category_name,
              td.name as difficulty_name
       FROM tasks t
       JOIN companies c ON c.company_id = t.company_id
       JOIN users u ON u.user_id = c.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE t.task_id = $1`,
      [parseInt(req.params.id)]
    );
    if (!rows.length) return res.status(404).json({ error: 'Задача не найдена.' });

    const task = await buildTask(rows[0]);
    res.json(task);
  } catch (err) {
    console.error('Get task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут публиковать задачи.' });
    }

    const { title, description, categoryId, difficultyId } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Заполните название и описание.' });
    }

    // Validate category and difficulty if provided
    if (categoryId) {
      const catCheck = await pool.query('SELECT 1 FROM task_categories WHERE category_id = $1', [categoryId]);
      if (!catCheck.rows.length) return res.status(400).json({ error: 'Неверная категория.' });
    }
    if (difficultyId) {
      const diffCheck = await pool.query('SELECT 1 FROM task_difficulties WHERE difficulty_id = $1', [difficultyId]);
      if (!diffCheck.rows.length) return res.status(400).json({ error: 'Неверный уровень сложности.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO tasks (title, description, company_id, category_id, difficulty_id, status)
       VALUES ($1, $2, $3, $4, $5, 'Open')
       RETURNING task_id`,
      [title, description, req.user.userId, categoryId || null, difficultyId || null]
    );

    const taskRes = await pool.query(
      `SELECT t.*, u.name as company_name,
              tc.name as category_name, td.name as difficulty_name
       FROM tasks t
       JOIN users u ON u.user_id = t.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE t.task_id = $1`,
      [rows[0].task_id]
    );
    const task = await buildTask(taskRes.rows[0]);
    res.status(201).json(task);
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/tasks/:id ─────────────────────────────────────────────────────
router.patch('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут редактировать задачи.' });
    }

    const taskId = parseInt(req.params.id);
    const taskCheck = await pool.query('SELECT company_id FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (taskCheck.rows[0].company_id !== req.user.userId) {
      return res.status(403).json({ error: 'Вы можете редактировать только свои задачи.' });
    }

    const { title, description, categoryId, difficultyId } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (title) { fields.push(`title = $${idx++}`); values.push(title); }
    if (description) { fields.push(`description = $${idx++}`); values.push(description); }
    if (categoryId !== undefined) {
      const catCheck = await pool.query('SELECT 1 FROM task_categories WHERE category_id = $1', [categoryId]);
      if (!catCheck.rows.length) return res.status(400).json({ error: 'Неверная категория.' });
      fields.push(`category_id = $${idx++}`); values.push(categoryId);
    }
    if (difficultyId !== undefined) {
      const diffCheck = await pool.query('SELECT 1 FROM task_difficulties WHERE difficulty_id = $1', [difficultyId]);
      if (!diffCheck.rows.length) return res.status(400).json({ error: 'Неверный уровень сложности.' });
      fields.push(`difficulty_id = $${idx++}`); values.push(difficultyId);
    }

    if (!fields.length) return res.status(400).json({ error: 'Нечего обновлять.' });

    values.push(taskId);
    await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE task_id = $${idx}`, values);

    const taskRes = await pool.query(
      `SELECT t.*, u.name as company_name,
              tc.name as category_name, td.name as difficulty_name
       FROM tasks t
       JOIN users u ON u.user_id = t.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE t.task_id = $1`,
      [taskId]
    );
    const task = await buildTask(taskRes.rows[0]);
    res.json(task);
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── DELETE /api/tasks/:id ────────────────────────────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Нет прав для удаления задачи.' });
    }

    const taskId = parseInt(req.params.id);
    const taskCheck = await pool.query('SELECT company_id FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });

    // Company can only delete own tasks; admin can delete any
    if (req.user.role === 'company' && taskCheck.rows[0].company_id !== req.user.userId) {
      return res.status(403).json({ error: 'Вы можете удалять только свои задачи.' });
    }

    await pool.query('DELETE FROM tasks WHERE task_id = $1', [taskId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/:id/apply ────────────────────────────────────────────────
router.post('/:id/apply', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Только студенты могут откликаться.' });
    }

    const taskId = parseInt(req.params.id);
    const { aboutMe, approach } = req.body;

    const taskRes = await pool.query('SELECT status FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskRes.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (taskRes.rows[0].status !== 'Open') {
      return res.status(400).json({ error: 'На эту задачу нельзя откликнуться.' });
    }

    const existing = await pool.query(
      'SELECT 1 FROM applications WHERE task_id = $1 AND student_id = $2',
      [taskId, req.user.userId]
    );
    if (existing.rows.length) {
      return res.status(400).json({ error: 'Вы уже откликнулись.' });
    }

    await pool.query(
      'INSERT INTO applications (task_id, student_id, about_me, approach) VALUES ($1, $2, $3, $4)',
      [taskId, req.user.userId, aboutMe || '', approach || '']
    );

    res.json({ success: true });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/tasks/:id/assign ─────────────────────────────────────────────
// Компания назначает исполнителя из числа откликнувшихся
router.patch('/:id/assign', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут назначать исполнителей.' });
    }

    const taskId = parseInt(req.params.id);
    const { studentId } = req.body;
    if (!studentId) return res.status(400).json({ error: 'Укажите studentId.' });

    // Check task belongs to this company and is Open
    const taskCheck = await pool.query(
      'SELECT company_id, status FROM tasks WHERE task_id = $1',
      [taskId]
    );
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (taskCheck.rows[0].company_id !== req.user.userId) {
      return res.status(403).json({ error: 'Это не ваша задача.' });
    }
    if (taskCheck.rows[0].status !== 'Open') {
      return res.status(400).json({ error: 'Задача уже не открыта.' });
    }

    // Check student has applied
    const appCheck = await pool.query(
      'SELECT 1 FROM applications WHERE task_id = $1 AND student_id = $2',
      [taskId, studentId]
    );
    if (!appCheck.rows.length) {
      return res.status(400).json({ error: 'Этот студент не откликался на задачу.' });
    }

    await pool.query(
      `UPDATE tasks SET assigned_to = $1, status = 'In Progress' WHERE task_id = $2`,
      [studentId, taskId]
    );

    const taskRes = await pool.query(
      `SELECT t.*, u.name as company_name,
              tc.name as category_name, td.name as difficulty_name
       FROM tasks t
       JOIN users u ON u.user_id = t.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE t.task_id = $1`,
      [taskId]
    );
    const task = await buildTask(taskRes.rows[0]);
    res.json(task);
  } catch (err) {
    console.error('Assign error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/tasks/:id/complete ───────────────────────────────────────────
// Компания отмечает задачу выполненной — студент получает XP, ранг пересчитывается
const XP_BY_DIFFICULTY = { 1: 10, 2: 25, 3: 50, 4: 100 };

router.patch('/:id/complete', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут закрывать задачи.' });
    }

    const taskId = parseInt(req.params.id);
    const taskCheck = await pool.query(
      'SELECT company_id, status, assigned_to, difficulty_id FROM tasks WHERE task_id = $1',
      [taskId]
    );
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    const t = taskCheck.rows[0];
    if (t.company_id !== req.user.userId) return res.status(403).json({ error: 'Это не ваша задача.' });
    if (t.status !== 'In Progress') return res.status(400).json({ error: 'Задача не в работе.' });

    // Award XP to student
    const xp = XP_BY_DIFFICULTY[t.difficulty_id] || 25;
    await pool.query(
      'UPDATE students SET experience = experience + $1 WHERE student_id = $2',
      [xp, t.assigned_to]
    );
    await updateStudentRank(t.assigned_to);

    await pool.query(`UPDATE tasks SET status = 'Completed' WHERE task_id = $1`, [taskId]);

    // Return updated task
    const taskRes = await pool.query(
      `SELECT t.*, u.name as company_name,
              tc.name as category_name, td.name as difficulty_name
       FROM tasks t
       JOIN users u ON u.user_id = t.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE t.task_id = $1`,
      [taskId]
    );
    const task = await buildTask(taskRes.rows[0]);
    res.json({ task, xpAwarded: xp });
  } catch (err) {
    console.error('Complete task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
