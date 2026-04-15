-- Payment and Wallet System Migration
BEGIN;

-- ─── Wallets ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wallets (
    user_id INT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    balance NUMERIC(12,2) DEFAULT 0.00,
    frozen_balance NUMERIC(12,2) DEFAULT 0.00, -- Money held for active tasks
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initialize wallets for all existing users
INSERT INTO wallets (user_id) 
SELECT user_id FROM users 
ON CONFLICT (user_id) DO NOTHING;

-- ─── Update Tasks for Mentorship ───────────────────────────
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS mentor_id INT REFERENCES mentors(mentor_id) ON DELETE SET NULL;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS mentor_share_pct INT DEFAULT 0 CHECK (mentor_share_pct >= 0 AND mentor_share_pct <= 100);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Pending'; -- Pending, Funded, Paid, Refunded

-- ─── Transactions History ───────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'deposit', 'payout', 'commission', 'payment_internal'
    task_id INT REFERENCES tasks(task_id) ON DELETE SET NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
