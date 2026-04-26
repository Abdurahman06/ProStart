const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Слишком много попыток входа. Попробуйте через 15 минут.' },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, max: 5,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Слишком много регистраций. Попробуйте позже.' },
});

const ROLE_MAP = { 1: 'student', 2: 'mentor', 3: 'company', 4: 'admin' };
const ROLE_ID = { student: 1, mentor: 2, company: 3, admin: 4 };

// Build user object from DB row + role-specific data
async function buildUserObject(userId) {
  const { rows } = await pool.query(
    `SELECT u.user_id, u.name, u.email, u.role_id, u.avatar_url, u.last_seen,
             s.experience, s.level, s.institution, s.is_premium, s.premium_until, s.profile_theme,
             m.expertise,
             c.description as company_description, c.website, c.location,
             r.name as role_name,
             w.balance, w.frozen_balance,
             (SELECT COUNT(*) FROM reviews WHERE target_id = u.user_id)::int as review_count,
             (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE target_id = u.user_id)::numeric(3, 2) as average_rating
       FROM users u
       LEFT JOIN students s ON s.student_id = u.user_id
      LEFT JOIN mentors m ON m.mentor_id = u.user_id
      LEFT JOIN companies c ON c.company_id = u.user_id
      LEFT JOIN admins a ON a.admin_id = u.user_id
      LEFT JOIN roles r ON r.role_id = u.role_id
      LEFT JOIN wallets w ON w.user_id = u.user_id
      WHERE u.user_id = $1`,
    [userId]
  );
  if (!rows.length) return null;
  const row = rows[0];
  const role = ROLE_MAP[row.role_id];
  const user = {
    id: row.user_id,
    name: row.name,
    email: row.email,
    role,
    avatarUrl: row.avatar_url || '',
    lastSeen: row.last_seen || null,
    balance: parseFloat(row.balance || 0),
    frozenBalance: parseFloat(row.frozen_balance || 0),
    averageRating: parseFloat(row.average_rating || 0),
    reviewCount: row.review_count || 0
  };
  if (role === 'student') {
    user.experience = row.experience || 0;
    user.level = row.level || 'Начинающий 1';
    user.institution = row.institution || '';
    user.isPremium = row.is_premium && new Date(row.premium_until) > new Date();
    user.premiumUntil = row.premium_until;
    user.profileTheme = row.profile_theme || 'Indigo';
    
    const countRes = await pool.query(
      "SELECT COUNT(*) FROM applications WHERE student_id = $1 AND applied_at > date_trunc('month', now())",
      [userId]
    );
    user.appsThisMonth = parseInt(countRes.rows[0].count);
    user.appLimit = user.isPremium ? 100 : 30;

    const pRes = await pool.query(
      'SELECT portfolio_id as id, title, description, url as link, image_url as "imageUrl", role, technologies, achievements, gallery_urls as "galleryUrls", review_text as "reviewText", review_author as "reviewAuthor" FROM portfolios WHERE student_id = $1',
      [userId]
    );
    user.portfolio = pRes.rows;
  }
  if (role === 'mentor') {
    user.expertise = row.expertise || '';
  }
  if (role === 'company') {
    user.description = row.company_description || '';
    user.website = row.website || '';
    user.location = row.location || '';
  }
  // admin has no extra fields
  return user;
}

// POST /api/auth/register
router.post('/register', registerLimiter, validate(schemas.register), async (req, res) => {
  try {
    const { name, email, password, role, institution } = req.body;
    if (role === 'student' && !institution) {
      return res.status(400).json({ error: 'Укажите учебное заведение.' });
    }
    const roleId = ROLE_ID[role];
    if (!roleId) return res.status(400).json({ error: 'Неверная роль.' });

    // Check existing
    const existing = await pool.query('SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (existing.rows.length) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role_id) VALUES ($1, $2, $3, $4) RETURNING user_id',
      [name, email, hash, roleId]
    );
    const userId = result.rows[0].user_id;

    // Create role-specific record
    if (role === 'student') {
      await pool.query('INSERT INTO students (student_id, institution) VALUES ($1, $2)', [userId, institution]);
    } else if (role === 'mentor') {
      await pool.query('INSERT INTO mentors (mentor_id) VALUES ($1)', [userId]);
    } else if (role === 'company') {
      await pool.query('INSERT INTO companies (company_id) VALUES ($1)', [userId]);
    } else if (role === 'admin') {
      await pool.query('INSERT INTO admins (admin_id) VALUES ($1)', [userId]);
    }

    // NEW: Create wallet
    await pool.query('INSERT INTO wallets (user_id, balance, frozen_balance) VALUES ($1, 0, 0)', [userId]);

    const user = await buildUserObject(userId);
    const token = jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, validate(schemas.login), async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query('SELECT user_id, password_hash, role_id, is_blocked FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (!result.rows.length) {
      return res.status(400).json({ error: 'Неверный email или пароль.' });
    }

    const row = result.rows[0];
    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Неверный email или пароль.' });
    }
    if (row.is_blocked) {
      return res.status(403).json({ error: 'Аккаунт заблокирован администратором. Обратитесь в поддержку.' });
    }

    const role = ROLE_MAP[row.role_id];
    const user = await buildUserObject(row.user_id);
    const token = jwt.sign({ userId: row.user_id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await buildUserObject(req.user.userId);
    if (!user) return res.status(404).json({ error: 'Пользователь не найден.' });
    res.json(user);
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

module.exports = router;
module.exports.buildUserObject = buildUserObject;
