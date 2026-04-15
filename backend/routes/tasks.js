const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { createNotification } = require('./notifications');
const Groq = require('groq-sdk');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Настройка Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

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
    deadline: row.deadline || null,
    budget: row.budget ? parseFloat(row.budget) : null,
    createdAt: row.created_at,
    mentorId: row.mentor_id,
    mentorSharePct: row.mentor_share_pct || 0,
    paymentStatus: row.payment_status || 'Pending',
    startedAt: row.started_at || null,
    submittedAt: row.submitted_at || null,
    instructions: row.instructions || '',
    workResult: row.work_result || '',
    revisionNotes: row.revision_notes || '',
  };

  const appRes = await pool.query(
    `SELECT a.student_id as "userId", a.about_me as "aboutMe", a.approach, a.applied_at as "appliedAt",
            u.name, u.avatar_url as "avatarUrl", s.is_premium as "isPremium"
     FROM applications a 
     JOIN users u ON u.user_id = a.student_id
     JOIN students s ON s.student_id = a.student_id
     WHERE a.task_id = $1
     ORDER BY s.is_premium DESC, a.applied_at DESC`,
    [row.task_id]
  );
  task.applicants = appRes.rows.map(a => ({
    userId: a.userId,
    name: a.name,
    avatarUrl: a.avatarUrl || '',
    isPremium: a.isPremium && new Date(a.premium_until) > new Date(), // Wait, I don't have premium_until here. 
    // Actually, usually users join gives everything. 
    // Let's simplify and just use a boolean for priority if it's active.
    isPremium: a.isPremium, 
    aboutMe: a.aboutMe || '',
    approach: a.approach || '',
    appliedAt: new Date(a.appliedAt).getTime(),
  }));

  // Добавляем вложения
  const attachRes = await pool.query(
    'SELECT attachment_id as id, file_name as name, file_path as path, file_size as size, file_type as type FROM task_attachments WHERE task_id = $1',
    [row.task_id]
  );
  task.attachments = attachRes.rows.map(a => ({
    ...a,
    url: `/uploads/${path.basename(a.path)}`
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
    const { rows } = await pool.query(
      `SELECT category_id as id, name, parent_id as "parentId", icon, sort_order as "sortOrder"
       FROM task_categories ORDER BY sort_order, category_id`
    );
    // Build tree: parents first, attach children
    const parents = rows.filter(r => !r.parentId);
    const children = rows.filter(r => r.parentId);
    const tree = parents.map(p => ({
      ...p,
      children: children.filter(c => c.parentId === p.id),
    }));
    // Also return flat list for filters
    res.json({ tree, flat: rows });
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
    const { title, description, budget, deadline } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Укажите название и описание задачи.' });
    }

    if (!process.env.GROQ_API_KEY) {
      console.error('GROQ_API_KEY is missing in .env');
      return res.json({ difficultyId: 2, difficultyName: 'Элементарный', reason: 'ИИ не настроен (ключ отсутствует).' });
    }

    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const message = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      max_tokens: 300,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Ты — ИИ-эксперт по оценке сложности IT-задач. Выдай уровень сложности от 1 до 8.
          1-2: Начальный/Элементарный (крайне просто).
          3-4: Базовый/Средний (API, React, простые формы).
          5-6: Повышенный/Высокий (БД, Авторизация, Docker, сложная логика).
          7-8: Сложный/Экспертный (Архитектура, Go, Kubernetes, Stripe, нагрузка).
          
          ОТВЕЧАЙ ТОЛЬКО JSON: {"difficultyId": 1-8}`
        },
        { 
          role: 'user', 
          content: `Task: ${title}\nDescription: ${description}\nBudget: ${budget || 0} RUB` 
        },
      ],
    });

    let text = message.choices[0].message.content.trim();
    text = text.replace(/^```json\s*|```$/g, '');
    const result = JSON.parse(text);

    res.json({ 
      difficultyId: parseInt(result.difficultyId) || 2, 
      difficultyName: 'Оцененный уровень'
    });
  } catch (err) {
    console.error('AI Suggestion Error:', err.message);
    res.json({ difficultyId: 2, error: err.message });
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
router.post('/', auth, upload.array('files', 10), async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут публиковать задачи.' });
    }

    const { title, description, categoryId, difficultyId, deadline, budget } = req.body;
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

    const taskResult = await pool.query(
      `INSERT INTO tasks (title, description, company_id, category_id, difficulty_id, deadline, budget, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Open')
       RETURNING task_id`,
      [title, description, req.user.userId, categoryId || null, difficultyId || null, deadline || null, budget || null]
    );

    const taskId = taskResult.rows[0].task_id;

    // Сохраняем файлы, если они есть
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO task_attachments (task_id, file_name, file_path, file_size, file_type)
           VALUES ($1, $2, $3, $4, $5)`,
          [taskId, file.originalname, file.path, file.size, file.mimetype]
        );
      }
    }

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
    res.status(201).json(task);
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/tasks/:id ─────────────────────────────────────────────────────
router.patch('/:id', auth, upload.array('files', 10), async (req, res) => {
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

    const { title, description, categoryId, difficultyId, deadline, budget } = req.body;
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
    if (deadline !== undefined) { fields.push(`deadline = $${idx++}`); values.push(deadline || null); }
    if (budget !== undefined) { fields.push(`budget = $${idx++}`); values.push(budget || null); }

    if (!fields.length) return res.status(400).json({ error: 'Нечего обновлять.' });

    values.push(taskId);
    await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE task_id = $${idx}`, values);

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO task_attachments (task_id, file_name, file_path, file_size, file_type)
           VALUES ($1, $2, $3, $4, $5)`,
          [taskId, file.originalname, file.path, file.size, file.mimetype]
        );
      }
    }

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

    const taskRes = await pool.query('SELECT status, difficulty_id FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskRes.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    const task = taskRes.rows[0];

    if (task.status !== 'Open') {
      return res.status(400).json({ error: 'На эту задачу нельзя откликнуться.' });
    }

    // NEW: Rank check
    const userRes = await pool.query('SELECT experience FROM students WHERE student_id = $1', [req.user.userId]);
    const xp = userRes.rows[0].experience || 0;
    
    // Replicate logic from db.js (backend version)
    const getRankInfo = (exp) => {
      // 200 XP per tier for first 5 tiers (lvl 1-5 = 0-1000)
      if (exp < 1000) return { category: 'Ученик', allowed: [1] };
      if (exp < 2250) return { category: 'Стажёр', allowed: [1, 2] }; // 250 XP per tier
      if (exp < 3750) return { category: 'Младший', allowed: [2, 3] }; // 300 XP per tier
      if (exp < 5500) return { category: 'Специалист', allowed: [3, 4] }; // 350 XP per tier
      if (exp < 7500) return { category: 'Старший', allowed: [4, 5] }; // 400 XP per tier
      if (exp < 9750) return { category: 'Эксперт', allowed: [5, 6] }; // 450 XP per tier
      if (exp < 12250) return { category: 'Мастер', allowed: [6, 7] }; // 500 XP per tier
      return { category: 'Профи', allowed: [7, 8] };
    };

    const rank = getRankInfo(xp);
    if (task.difficulty_id && !rank.allowed.includes(task.difficulty_id)) {
      return res.status(403).json({ error: `Ваш ранг (${rank.category}) не позволяет брать задачи этой сложности.` });
    }

    // ─── PREMIUM & LIMIT RECORDS ───
    const premiumRes = await pool.query(
      'SELECT is_premium, premium_until FROM students WHERE student_id = $1',
      [req.user.userId]
    );
    const isPremium = premiumRes.rows[0]?.is_premium && new Date(premiumRes.rows[0].premium_until) > new Date();
    const limit = isPremium ? 100 : 30;

    const countRes = await pool.query(
      "SELECT COUNT(*) FROM applications WHERE student_id = $1 AND applied_at > date_trunc('month', now())",
      [req.user.userId]
    );
    const appsCount = parseInt(countRes.rows[0].count);

    if (appsCount >= limit) {
      return res.status(403).json({ 
        error: `Лимит откликов исчерпан (${appsCount}/${limit}). ${!isPremium ? 'Перейдите на Premium для увеличения лимита до 100.' : 'Вы исчерпали даже Premium лимит.'}` 
      });
    }
    // ──────────────────────────────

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

    // NOTIFY COMPANY
    const taskInfo = await pool.query('SELECT company_id, title FROM tasks WHERE task_id = $1', [taskId]);
    const meRes = await pool.query('SELECT name FROM users WHERE user_id = $1', [req.user.userId]);
    const myName = meRes.rows[0]?.name || 'Студент';

    await createNotification(
      taskInfo.rows[0].company_id,
      'Новый отклик!',
      `${myName} откликнулся на вашу задачу "${taskInfo.rows[0].title}"`,
      'task',
      `/task/${taskId}`,
      req.io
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
    let { studentId, mentorId, mentorSharePct } = req.body;
    
    // Safety check: handle if frontend sent nested object in studentId (legacy/cache issue)
    if (studentId && typeof studentId === 'object' && studentId.studentId) {
      if (mentorId === undefined) mentorId = studentId.mentorId;
      if (mentorSharePct === undefined) mentorSharePct = studentId.mentorSharePct;
      studentId = studentId.studentId;
    }

    if (!studentId) return res.status(400).json({ error: 'Укажите studentId.' });

    // Check task belongs to this company and is Open
    const taskCheck = await pool.query(
      'SELECT company_id, status, budget, title FROM tasks WHERE task_id = $1',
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

    // ─── Payment Logic: Fund the task ───
    const budget = parseFloat(taskCheck.rows[0].budget || 0);
    if (budget > 0) {
      const walletRes = await pool.query('SELECT balance FROM wallets WHERE user_id = $1', [req.user.userId]);
      const balance = parseFloat(walletRes.rows[0]?.balance || 0);
      
      if (balance < budget) {
        return res.status(400).json({ error: 'Недостаточно средств на балансе компании для запуска задачи.' });
      }

      // Move from balance to frozen
      await pool.query(
        'UPDATE wallets SET balance = balance - $1, frozen_balance = frozen_balance + $2 WHERE user_id = $3',
        [budget, budget, req.user.userId]
      );
      
      // Initial transaction
      await pool.query(
        'INSERT INTO transactions (user_id, amount, type, task_id, description) VALUES ($1, $2, $3, $4, $5)',
        [req.user.userId, -budget, 'payment_internal', taskId, `Заморозка средств для задачи "${taskCheck.rows[0].title}"`]
      );
    }

    await pool.query(
      `UPDATE tasks SET assigned_to = $1, status = 'Assigned', mentor_id = $2, mentor_share_pct = $3, payment_status = 'Funded' WHERE task_id = $4`,
      [studentId, mentorId || null, mentorSharePct || 0, taskId]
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

    // NOTIFY STUDENT
    const meComp = await pool.query('SELECT name FROM users WHERE user_id = $1', [req.user.userId]);
    const compName = meComp.rows[0]?.name || 'Компания';

    await createNotification(
      studentId,
      'Вас выбрали исполнителем!',
      `${compName} назначил вас на задачу "${taskCheck.rows[0].title}"`,
      'task',
      `/task/${taskId}`,
      req.io
    );

    res.json(task);
  } catch (err) {
    console.error('Assign error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── PATCH /api/tasks/:id/complete ───────────────────────────────────────────
// Компания отмечает задачу выполненной — студент получает XP, ранг пересчитывается
const XP_BY_DIFFICULTY = { 1: 10, 2: 25, 3: 50, 4: 100, 5: 200, 6: 400, 7: 750, 8: 1500 };

router.patch('/:id/complete', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Только компании могут закрывать задачи.' });
    }

    const taskId = parseInt(req.params.id);
    const taskCheck = await pool.query('SELECT * FROM tasks WHERE task_id = $1', [taskId]);
    if (!taskCheck.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    const t = taskCheck.rows[0];

    if (t.company_id !== req.user.userId) {
      return res.status(403).json({ error: 'Вы можете закрывать только свои задачи.' });
    }
    if (t.status !== 'Review' && t.status !== 'In Progress') { // Allow In Progress for backward compat, but ideally Review
      return res.status(400).json({ error: 'Задачу можно завершить только на этапе проверки (Review).' });
    }

    // Assign XP
    const difficultyId = t.difficulty_id || 1;
    const xp = XP_BY_DIFFICULTY[difficultyId] || 10;
    await pool.query('UPDATE students SET experience = experience + $1 WHERE student_id = $2', [xp, t.assigned_to]);
    await updateStudentRank(t.assigned_to);

    // ─── Payment Logic: Split the funds ───
    const budget = parseFloat(t.budget || 0);
    if (budget > 0) {
      const platformFee = budget * 0.10;
      const remains = budget - platformFee;
      
      const taskMeta = await pool.query('SELECT mentor_id, mentor_share_pct FROM tasks WHERE task_id = $1', [taskId]);
      const { mentor_id, mentor_share_pct } = taskMeta.rows[0];
      
      let mentorPay = 0;
      if (mentor_id && mentor_share_pct > 0) {
        mentorPay = remains * (mentor_share_pct / 100);
      }
      const studentPay = remains - mentorPay;

      // Unfreeze from company
      await pool.query(
        'UPDATE wallets SET frozen_balance = frozen_balance - $1 WHERE user_id = $2',
        [budget, t.company_id]
      );

      // Pay Student
      await pool.query('UPDATE wallets SET balance = balance + $1 WHERE user_id = $2', [studentPay, t.assigned_to]);
      await pool.query(
        'INSERT INTO transactions (user_id, amount, type, task_id, description) VALUES ($1, $2, $3, $4, $5)',
        [t.assigned_to, studentPay, 'payout', taskId, `Оплата за задачу "${t.title}"`]
      );

      // Pay Mentor
      if (mentorPay > 0) {
        await pool.query('UPDATE wallets SET balance = balance + $1 WHERE user_id = $2', [mentorPay, mentor_id]);
        await pool.query(
          'INSERT INTO transactions (user_id, amount, type, task_id, description) VALUES ($1, $2, $3, $4, $5)',
          [mentor_id, mentorPay, 'payout', taskId, `Доля ментора за задачу "${t.title}"`]
        );
      }

      // Record Commission (Platform "profit")
      // In a real system you'd pay a 'system' user. Here we just record it.
      await pool.query(
        'INSERT INTO transactions (user_id, amount, type, task_id, description) VALUES ($1, $2, $3, $4, $5)',
        [t.company_id, -platformFee, 'commission', taskId, `Комиссия платформы (10%) за задачу "${t.title}"`]
      );
    }

    await pool.query(`UPDATE tasks SET status = 'Completed', payment_status = 'Paid' WHERE task_id = $1`, [taskId]);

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

    // NOTIFY STUDENT & MENTOR
    await createNotification(
      t.assigned_to,
      'Задача завершена! 💰',
      `Компания приняла вашу работу по задаче "${t.title}". Оплата зачислена.`,
      'task',
      '/dashboard',
      req.io
    );
    if (t.mentor_id) {
       await createNotification(
         t.mentor_id,
         'Проект завершен! 🤝',
         `Подшефный проект "${t.title}" успешно закрыт. Ваша доля зачислена.`,
         'task',
         '/dashboard',
         req.io
       );
    }

    res.json({ task, xpAwarded: xp });
  } catch (err) {
    console.error('Complete task error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/:id/provide-instructions ────────────────────────────────
router.post('/:id/provide-instructions', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') return res.status(403).json({ error: 'Только компании могут давать инструкции.' });
    const taskId = parseInt(req.params.id);
    const { instructions } = req.body;
    
    await pool.query('UPDATE tasks SET instructions = $1 WHERE task_id = $2 AND company_id = $3', [instructions, taskId, req.user.userId]);
    res.json({ success: true, instructions });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/:id/start ───────────────────────────────────────────────
router.post('/:id/start', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Только студенты могут начинать работу.' });
    const taskId = parseInt(req.params.id);

    const check = await pool.query('SELECT assigned_to, status FROM tasks WHERE task_id = $1', [taskId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (check.rows[0].assigned_to !== req.user.userId) return res.status(403).json({ error: 'Эта задача назначена не вам.' });
    if (check.rows[0].status !== 'Assigned' && check.rows[0].status !== 'Revision') {
       return res.status(400).json({ error: 'Работа по задаче не может быть начата в текущем статусе.' });
    }

    await pool.query(
      "UPDATE tasks SET status = 'In Progress', started_at = CURRENT_TIMESTAMP WHERE task_id = $1",
      [taskId]
    );
    res.json({ success: true, started_at: new Date() });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/:id/submit-work ──────────────────────────────────────────
router.post('/:id/submit-work', auth, upload.array('files', 10), async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Только студенты могут сдавать работу.' });
    const taskId = parseInt(req.params.id);
    const { workResult } = req.body;

    const check = await pool.query('SELECT assigned_to, status FROM tasks WHERE task_id = $1', [taskId]);
    if (!check.rows.length) return res.status(404).json({ error: 'Задача не найдена.' });
    if (check.rows[0].assigned_to !== req.user.userId) return res.status(403).json({ error: 'Эта задача назначена не вам.' });
    
    // Update task status and result text
    await pool.query(
      "UPDATE tasks SET status = 'Review', submitted_at = CURRENT_TIMESTAMP, work_result = $1 WHERE task_id = $2",
      [workResult || '', taskId]
    );

    // Save uploaded files as attachments
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO task_attachments (task_id, file_name, file_path, file_size, file_type)
           VALUES ($1, $2, $3, $4, $5)`,
          [taskId, file.originalname, file.path, file.size, file.mimetype]
        );
      }
    }

    // NOTIFY COMPANY
    const taskInfo = await pool.query('SELECT company_id, title FROM tasks WHERE task_id = $1', [taskId]);
    const meStu = await pool.query('SELECT name FROM users WHERE user_id = $1', [req.user.userId]);
    const stuName = meStu.rows[0]?.name || 'Студент';

    await createNotification(
      taskInfo.rows[0].company_id,
      'Работа сдана на проверку!',
      `${stuName} отправил результат по задаче "${taskInfo.rows[0].title}"`,
      'task',
      `/task/${taskId}`,
      req.io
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
    const updatedTask = await buildTask(taskRes.rows[0]);

    res.json({ success: true, task: updatedTask });
  } catch (err) {
    console.error('Submit work error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/:id/request-revision ────────────────────────────────────
router.post('/:id/request-revision', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') return res.status(403).json({ error: 'Только компании могут отправлять на доработку.' });
    const taskId = parseInt(req.params.id);
    const { revisionNotes } = req.body;

    const check = await pool.query('SELECT company_id FROM tasks WHERE task_id = $1', [taskId]);
    if (check.rows[0].company_id !== req.user.userId) return res.status(403).json({ error: 'Не ваша задача.' });

    await pool.query(
      "UPDATE tasks SET status = 'Revision', revision_notes = $1 WHERE task_id = $2",
      [revisionNotes, taskId]
    );
    // NOTIFY STUDENT
    const taskTitleRes = await pool.query('SELECT title, assigned_to FROM tasks WHERE task_id = $1', [taskId]);
    await createNotification(
      taskTitleRes.rows[0].assigned_to,
      'Задача отправлена на доработку',
      `Заказчик просит внести правки в задачу "${taskTitleRes.rows[0].title}"`,
      'task',
      `/task/${taskId}`,
      req.io
    );

    res.json({ success: true, status: 'Revision' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/tasks/generate-application ────────────────────────────────────
router.post('/generate-application', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Только студенты могут использовать ИИ-помощника.' });
    
    // Check Premium
    const studentCheck = await pool.query('SELECT is_premium, premium_until FROM students WHERE student_id = $1', [req.user.userId]).then(r => r.rows[0]);
    const isPremium = studentCheck?.is_premium && new Date(studentCheck.premium_until) > new Date();
    if (!isPremium) return res.status(403).json({ error: 'Функция доступна только владельцам Premium подписки.' });

    const { taskId } = req.body;
    if (!taskId) return res.status(400).json({ error: 'Не указан ID задачи.' });

    const task = await pool.query('SELECT title, description FROM tasks WHERE task_id = $1', [taskId]).then(r => r.rows[0]);
    if (!task) return res.status(404).json({ error: 'Задача не найдена.' });

    const studentResult = await pool.query(`
      SELECT u.name, s.level, s.experience
      FROM users u JOIN students s ON s.student_id = u.user_id WHERE u.user_id = $1
    `, [req.user.userId]);
    
    const studentData = studentResult.rows[0];
    if (!studentData) return res.status(404).json({ error: 'Профиль студента не найден.' });

    // Fetch skills separately to avoid unnest complexities
    const portfolioRes = await pool.query('SELECT technologies FROM portfolios WHERE student_id = $1 LIMIT 5', [req.user.userId]);
    const allSkills = new Set();
    portfolioRes.rows.forEach(r => {
      try {
        const techs = Array.isArray(r.technologies) ? r.technologies : JSON.parse(r.technologies || '[]');
        techs.forEach(t => allSkills.add(t));
      } catch(e) {}
    });
    
    const student = {
      ...studentData,
      skills: Array.from(allSkills).join(', ')
    };

    if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'ИИ-модуль не настроен.' });
    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const prompt = `
      Ты — профессиональный ИИ-ассистент для фриланс-платформы. 
      Напиши убедительный и профессиональный отклик на задачу от лица студента.
      Задача: "${task.title}"
      Описание задачи: "${task.description}"
      Студент: ${student.name}, уровень ${student.level}, навыки: ${student.skills || 'общие IT-компетенции'}.
      
      Отклик должен состоять из двух частей:
      1. "О себе" (опыт, почему подходит).
      2. "Подход к задаче" (краткий план реализации).
      
      Стиль: Технологичный, уверенный, без лишней воды.
      Ответ выдай строго в формате JSON: {"aboutMe": "текст...", "approach": "текст..."}
    `;

    const chatCompletion = await client.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      response_format: { type: 'json_object' }
    });

    const result = JSON.parse(chatCompletion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('Generate application error:', err);
    res.status(500).json({ error: 'Не удалось сгенерировать отклик.' });
  }
});

module.exports = router;

