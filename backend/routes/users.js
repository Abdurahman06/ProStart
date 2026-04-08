const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');
const { buildUserObject } = require('./auth');
const upload = require('../middleware/upload');

// GET /api/users?role=mentor
router.get('/', async (req, res) => {
  try {
    const { role } = req.query;
    let query = `
      SELECT u.user_id, u.name, u.email, u.role_id, u.avatar_url, r.name as role_name,
             s.experience, s.level,
             m.expertise,
             c.description as company_description, c.website, c.location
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
      const user = { id: row.user_id, name: row.name, email: row.email, role: r, avatarUrl: row.avatar_url || '' };
      if (r === 'student') {
        user.experience = row.experience || 0;
        user.level = row.level || 'Начинающий 1';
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
    const { name, email, expertise, description, website, location } = req.body;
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

module.exports = router;
