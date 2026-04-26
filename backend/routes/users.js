const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { buildUserObject } = require('./auth');
const Groq = require('groq-sdk');
const upload = require('../middleware/upload');
const uploadPortfolio = require('../middleware/uploadPortfolio');

// GET /api/users/me/applications — current student's applications with task and viewed_at
router.get('/me/applications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Доступно только студентам.' });
    }
    const userId = req.user.userId;
    const { rows } = await pool.query(
      `SELECT
         a.application_id as "applicationId",
         a.task_id        as "taskId",
         a.about_me       as "aboutMe",
         a.approach,
         a.applied_at     as "appliedAt",
         a.viewed_at      as "viewedAt",
         t.title          as "taskTitle",
         t.description    as "taskDescription",
         t.status         as "taskStatus",
         t.budget,
         t.deadline,
         t.company_id     as "companyId",
         t.assigned_to    as "assignedTo",
         u.name           as "companyName",
         tc.name          as "categoryName",
         td.name          as "difficultyName",
         EXISTS (
           SELECT 1 FROM messages m
           JOIN chats c ON c.chat_id = m.chat_id
           WHERE c.task_id = a.task_id
             AND m.sender_id = t.company_id
             AND m.chat_id IN (
               SELECT chat_id FROM chat_participants WHERE user_id = a.student_id
             )
         ) AS "companyReplied"
       FROM applications a
       JOIN tasks t ON t.task_id = a.task_id
       JOIN users u ON u.user_id = t.company_id
       LEFT JOIN task_categories tc ON tc.category_id = t.category_id
       LEFT JOIN task_difficulties td ON td.difficulty_id = t.difficulty_id
       WHERE a.student_id = $1
       ORDER BY a.applied_at DESC`,
      [userId]
    );
    res.json(rows.map(r => ({
      ...r,
      appliedAt: new Date(r.appliedAt).getTime(),
      viewedAt: r.viewedAt ? new Date(r.viewedAt).getTime() : null,
      budget: r.budget ? parseFloat(r.budget) : null,
      isAssignedToMe: r.assignedTo === userId,
      isRejected: r.assignedTo && r.assignedTo !== userId,
    })));
  } catch (err) {
    console.error('Get my applications error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/users/me/applications/mark-viewed — company marks applications as viewed
// Body: { taskId, studentIds?: number[] }  — if studentIds omitted, marks all applicants of the task
router.post('/me/applications/mark-viewed', auth, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Доступно только компаниям.' });
    }
    const { taskId, studentIds } = req.body || {};
    if (!taskId) return res.status(400).json({ error: 'Укажите taskId.' });

    // Only the task's owner company can mark
    const own = await pool.query('SELECT 1 FROM tasks WHERE task_id = $1 AND company_id = $2', [taskId, req.user.userId]);
    if (!own.rows.length) return res.status(403).json({ error: 'Это не ваша задача.' });

    if (Array.isArray(studentIds) && studentIds.length) {
      await pool.query(
        `UPDATE applications SET viewed_at = NOW()
         WHERE task_id = $1 AND student_id = ANY($2::int[]) AND viewed_at IS NULL`,
        [taskId, studentIds]
      );
    } else {
      await pool.query(
        `UPDATE applications SET viewed_at = NOW()
         WHERE task_id = $1 AND viewed_at IS NULL`,
        [taskId]
      );
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Mark viewed error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// GET /api/users?role=mentor
router.get('/', async (req, res) => {
  try {
    const { role } = req.query;
    let query = `
      SELECT u.user_id, u.name, u.email, u.role_id, u.avatar_url, u.last_seen, r.name as role_name,
             s.experience, s.level, s.institution,
             m.expertise,
             c.description as company_description, c.website, c.location,
             (SELECT COUNT(*) FROM reviews WHERE target_id = u.user_id)::int as review_count,
             (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE target_id = u.user_id)::numeric(3,2) as average_rating
      FROM users u
      JOIN roles r ON r.role_id = u.role_id
      LEFT JOIN students s ON s.student_id = u.user_id
      LEFT JOIN mentors m ON m.mentor_id = u.user_id
      LEFT JOIN companies c ON c.company_id = u.user_id
    `;
    const params = [];

    if (role) {
      query += ' WHERE r.name = $1';
      params.push(role);
    }

    query += ' ORDER BY u.user_id';

    const { rows } = await pool.query(query, params);
    const ROLE_MAP = { 1: 'student', 2: 'mentor', 3: 'company' };

    const users = rows.map(row => {
      const r = ROLE_MAP[row.role_id];
      const user = { 
        id: row.user_id, 
        name: row.name, 
        email: row.email, 
        role: r, 
        avatarUrl: row.avatar_url || '', 
        lastSeen: row.last_seen || null,
        averageRating: parseFloat(row.average_rating || 0),
        reviewCount: row.review_count || 0
      };
      if (r === 'student') {
        user.experience = row.experience || 0;
        user.level = row.level || 'Начинающий 1';
        user.institution = row.institution || '';
      }
      if (r === 'mentor') {
        user.expertise = row.expertise || '';
      }
      if (r === 'company') {
        user.description = row.company_description || '';
        user.website = row.website || '';
        user.location = row.location || '';
      }
      return user;
    });

    res.json(users);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const user = await buildUserObject(parseInt(req.params.id));
    if (!user) return res.status(404).json({ error: 'Пользователь не найден.' });
    res.json(user);
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// PATCH /api/users/me
router.patch('/me', auth, upload.single('avatar'), async (req, res) => {
  try {
    const { name, email, expertise, institution, description, website, location } = req.body;
    const userId = req.user.userId;

    // Check email uniqueness
    if (email) {
      const existing = await pool.query(
        'SELECT 1 FROM users WHERE email = $1 AND user_id != $2',
        [email, userId]
      );
      if (existing.rows.length) {
        return res.status(400).json({ error: 'Пользователь с таким email уже существует.' });
      }
    }

    // Update users table
    const fields = [];
    const values = [];
    let idx = 1;

    if (name) { fields.push(`name = $${idx++}`); values.push(name); }
    if (email) { fields.push(`email = $${idx++}`); values.push(email); }

    // Avatar file uploaded
    if (req.file) {
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      fields.push(`avatar_url = $${idx++}`);
      values.push(avatarUrl);
    }

    if (fields.length) {
      values.push(userId);
      await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE user_id = $${idx}`, values);
    }

    // Update mentor expertise
    if (req.user.role === 'mentor' && expertise !== undefined) {
      await pool.query('UPDATE mentors SET expertise = $1 WHERE mentor_id = $2', [expertise, userId]);
    }

    // Update student fields
    if (req.user.role === 'student') {
      const sFields = [];
      const sValues = [];
      let sIdx = 1;

      if (institution !== undefined) { sFields.push(`institution = $${sIdx++}`); sValues.push(institution); }
      
      // NEW: Profile Theme (Premium only)
      const { profileTheme } = req.body;
      if (profileTheme !== undefined) {
         // Check Premium
         const pCheck = await pool.query('SELECT is_premium FROM students WHERE student_id = $1', [userId]);
         if (pCheck.rows[0]?.is_premium) {
           sFields.push(`profile_theme = $${sIdx++}`); 
           sValues.push(profileTheme);
         }
      }

      if (sFields.length) {
        sValues.push(userId);
        await pool.query(`UPDATE students SET ${sFields.join(', ')} WHERE student_id = $${sIdx}`, sValues);
      }
    }

    // Update company fields
    if (req.user.role === 'company') {
      const cFields = [];
      const cValues = [];
      let cIdx = 1;

      if (description !== undefined) { cFields.push(`description = $${cIdx++}`); cValues.push(description); }
      if (website !== undefined) { cFields.push(`website = $${cIdx++}`); cValues.push(website); }
      if (location !== undefined) { cFields.push(`location = $${cIdx++}`); cValues.push(location); }

      if (cFields.length) {
        cValues.push(userId);
        await pool.query(`UPDATE companies SET ${cFields.join(', ')} WHERE company_id = $${cIdx}`, cValues);
      }
    }

    const user = await buildUserObject(userId);
    res.json(user);
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── Portfolio CRUD ───────────────────────────────────────────

// POST /api/users/me/portfolio — add portfolio item
router.post('/me/portfolio', auth, uploadPortfolio.fields([{ name: 'cover', maxCount: 1 }, { name: 'gallery', maxCount: 5 }]), async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Только студенты могут добавлять проекты в портфолио.' });
    }
    const { title, description, url, role, technologies, achievements, reviewText, reviewAuthor } = req.body;
    if (!title) return res.status(400).json({ error: 'Укажите название проекта.' });

    let coverUrl = '';
    let galleryUrls = [];

    if (req.files) {
      if (req.files.cover && req.files.cover.length > 0) {
        coverUrl = `/uploads/portfolios/${req.files.cover[0].filename}`;
      }
      if (req.files.gallery && req.files.gallery.length > 0) {
        galleryUrls = req.files.gallery.map(f => `/uploads/portfolios/${f.filename}`);
      }
    }

    let parsedTechs = [];
    try {
      parsedTechs = technologies ? JSON.parse(technologies) : [];
    } catch(e) {}

    const { rows } = await pool.query(
      `INSERT INTO portfolios (student_id, title, description, url, image_url, role, technologies, achievements, gallery_urls, review_text, review_author)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING portfolio_id as id, title, description, url as link, image_url as "imageUrl", role, technologies, achievements, gallery_urls as "galleryUrls", review_text as "reviewText", review_author as "reviewAuthor", created_at as "createdAt"`,
      [req.user.userId, title, description || '', url || '', coverUrl, role || '', JSON.stringify(parsedTechs), achievements || '', JSON.stringify(galleryUrls), reviewText || '', reviewAuthor || '']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Add portfolio error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// PATCH /api/users/me/portfolio/:id — update portfolio item
router.patch('/me/portfolio/:id', auth, uploadPortfolio.fields([{ name: 'cover', maxCount: 1 }, { name: 'gallery', maxCount: 5 }]), async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Только студенты могут редактировать портфолио.' });
    }
    const portfolioId = parseInt(req.params.id);
    const check = await pool.query(
      'SELECT 1 FROM portfolios WHERE portfolio_id = $1 AND student_id = $2',
      [portfolioId, req.user.userId]
    );
    if (!check.rows.length) return res.status(404).json({ error: 'Проект не найден.' });

    const { title, description, url, role, technologies, achievements, reviewText, reviewAuthor } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined) { fields.push(`title = $${idx++}`); values.push(title); }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description); }
    if (url !== undefined) { fields.push(`url = $${idx++}`); values.push(url); }
    if (role !== undefined) { fields.push(`role = $${idx++}`); values.push(role); }
    if (achievements !== undefined) { fields.push(`achievements = $${idx++}`); values.push(achievements); }
    if (reviewText !== undefined) { fields.push(`review_text = $${idx++}`); values.push(reviewText); }
    if (reviewAuthor !== undefined) { fields.push(`review_author = $${idx++}`); values.push(reviewAuthor); }
    
    if (technologies !== undefined) {
      let parsedTechs = [];
      try { parsedTechs = JSON.parse(technologies); } catch(e) {}
      fields.push(`technologies = $${idx++}`); 
      values.push(JSON.stringify(parsedTechs));
    }

    if (req.files) {
      if (req.files.cover && req.files.cover.length > 0) {
        fields.push(`image_url = $${idx++}`);
        values.push(`/uploads/portfolios/${req.files.cover[0].filename}`);
      }
      if (req.files.gallery && req.files.gallery.length > 0) {
        const galleryUrls = req.files.gallery.map(f => `/uploads/portfolios/${f.filename}`);
        fields.push(`gallery_urls = $${idx++}`);
        values.push(JSON.stringify(galleryUrls));
      }
    }

    if (!fields.length) return res.status(400).json({ error: 'Нечего обновлять.' });

    values.push(portfolioId);
    await pool.query(`UPDATE portfolios SET ${fields.join(', ')} WHERE portfolio_id = $${idx}`, values);

    const { rows } = await pool.query(
      `SELECT portfolio_id as id, title, description, url as link, image_url as "imageUrl", role, technologies, achievements, gallery_urls as "galleryUrls", review_text as "reviewText", review_author as "reviewAuthor", created_at as "createdAt"
       FROM portfolios WHERE portfolio_id = $1`,
      [portfolioId]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error('Update portfolio error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// DELETE /api/users/me/portfolio/:id — remove portfolio item
router.delete('/me/portfolio/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Только студенты могут удалять проекты из портфолио.' });
    }
    const portfolioId = parseInt(req.params.id);
    const check = await pool.query(
      'SELECT 1 FROM portfolios WHERE portfolio_id = $1 AND student_id = $2',
      [portfolioId, req.user.userId]
    );
    if (!check.rows.length) return res.status(404).json({ error: 'Проект не найден.' });

    await pool.query('DELETE FROM portfolios WHERE portfolio_id = $1', [portfolioId]);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete portfolio error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// ─── POST /api/users/generate-portfolio ──────────────────────────────────────
router.post('/generate-portfolio', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ error: 'Только студенты могут использовать ИИ-помощника.' });

    // Check Premium
    const studentCheck = await pool.query('SELECT is_premium, premium_until FROM students WHERE student_id = $1', [req.user.userId]).then(r => r.rows[0]);
    const isPremium = studentCheck?.is_premium && new Date(studentCheck.premium_until) > new Date();
    if (!isPremium) return res.status(403).json({ error: 'Функция доступна только владельцам Premium подписки.' });

    const { title, technologies } = req.body;
    if (!title) return res.status(400).json({ error: 'Укажите хотя бы название проекта.' });

    if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'ИИ-модуль не настроен.' });
    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const prompt = `
      Ты — ИИ-профессионал по написанию портфолио для разработчиков/дизайнеров.
      На основе названия проекта и технологий напиши:
      1. Профессиональное описание проекта.
      2. Твою роль (например, Lead Developer, UI Designer).
      3. Список типичных достижений (achievements) для такого проекта.

      Проект: "${title}"
      Технологии: "${technologies || 'не указаны'}"
      
      Стиль: Лаконичный, профессиональный, впечатляющий для рекрутеров.
      Ответ выдай строго в формате JSON: {"description": "...", "role": "...", "achievements": "..."}
    `;

    const chatCompletion = await client.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      response_format: { type: 'json_object' }
    });

    const result = JSON.parse(chatCompletion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('Generate portfolio error:', err);
    res.status(500).json({ error: 'Не удалось сгенерировать данные портфолио.' });
  }
});

module.exports = router;
