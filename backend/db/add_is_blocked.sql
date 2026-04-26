-- Block flag for user accounts. Safe to run multiple times.
BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_users_is_blocked ON users(is_blocked);
COMMIT;
