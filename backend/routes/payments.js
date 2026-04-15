const router = require('express').Router();
const pool = require('../db/pool');
const { auth } = require('../middleware/auth');

// Get wallet and transactions
router.get('/me', auth, async (req, res) => {
  try {
    const walletRes = await pool.query('SELECT balance, frozen_balance as "frozenBalance" FROM wallets WHERE user_id = $1', [req.user.userId]);
    const transRes = await pool.query(
      'SELECT amount, type, description, created_at as "createdAt", task_id as "taskId" FROM transactions WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.userId]
    );
    
    res.json({
      balance: parseFloat(walletRes.rows[0]?.balance || 0),
      frozenBalance: parseFloat(walletRes.rows[0]?.frozenBalance || 0),
      transactions: transRes.rows.map(t => ({
        ...t,
        amount: parseFloat(t.amount),
        createdAt: new Date(t.createdAt).getTime()
      }))
    });
  } catch (err) {
    console.error('Get wallet error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// Simulated deposit
router.post('/deposit', auth, async (req, res) => {
  try {
    const { amount } = req.body;
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return res.status(400).json({ error: 'Неверная сумма.' });

    await pool.query('UPDATE wallets SET balance = balance + $1 WHERE user_id = $2', [val, req.user.userId]);
    await pool.query(
      'INSERT INTO transactions (user_id, amount, type, description) VALUES ($1, $2, $3, $4)',
      [req.user.userId, val, 'deposit', 'Пополнение баланса (симуляция)']
    );

    const wallet = await pool.query('SELECT balance FROM wallets WHERE user_id = $1', [req.user.userId]);
    res.json({ balance: parseFloat(wallet.rows[0].balance) });
  } catch (err) {
    console.error('Deposit error:', err);
    res.status(500).json({ error: 'Ошибка сервера.' });
  }
});

// Purchase Premium
router.post('/buy-premium', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    const PREMIUM_PRICE = 199;
    
    await client.query('BEGIN');
    
    const walletRes = await client.query('SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE', [req.user.userId]);
    const balance = parseFloat(walletRes.rows[0]?.balance || 0);

    if (balance < PREMIUM_PRICE) {
      throw new Error('Недостаточно средств на балансе. Нужно 199 ₽.');
    }

    // Deduct money
    await client.query('UPDATE wallets SET balance = balance - $1 WHERE user_id = $2', [PREMIUM_PRICE, req.user.userId]);
    
    // Update premium status
    // Add 30 days to existing premium_until or now()
    await client.query(
      `UPDATE students 
       SET is_premium = TRUE, 
           premium_until = COALESCE(GREATEST(premium_until, NOW()), NOW()) + INTERVAL '30 days'
       WHERE student_id = $1`,
      [req.user.userId]
    );

    // Transaction record
    await client.query(
      'INSERT INTO transactions (user_id, amount, type, description) VALUES ($1, $2, $3, $4)',
      [req.user.userId, -PREMIUM_PRICE, 'payment_internal', 'Покупка Premium подписки (30 дней)']
    );

    await client.query('COMMIT');
    res.json({ success: true, message: 'Premium подписка успешно оформлена!' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
