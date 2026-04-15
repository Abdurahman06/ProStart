-- ProStart DB Migration v2
-- Adds: deadline/budget to tasks, extends companies, adds reviews table
-- Run: psql -U postgres -d prostart_db -f backend/db/migrate_v2.sql

BEGIN;

-- ─── Add missing columns to companies ────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='description') THEN
    ALTER TABLE companies ADD COLUMN description TEXT DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='website') THEN
    ALTER TABLE companies ADD COLUMN website VARCHAR(255) DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='companies' AND column_name='location') THEN
    ALTER TABLE companies ADD COLUMN location VARCHAR(200) DEFAULT '';
  END IF;
END $$;

-- ─── Add deadline + budget to tasks ──────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tasks' AND column_name='deadline') THEN
    ALTER TABLE tasks ADD COLUMN deadline DATE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tasks' AND column_name='budget') THEN
    ALTER TABLE tasks ADD COLUMN budget NUMERIC(10,2);
  END IF;
END $$;

-- ─── Reviews table ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
    review_id SERIAL PRIMARY KEY,
    task_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    target_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_review_task FOREIGN KEY (task_id) REFERENCES tasks(task_id) ON DELETE CASCADE,
    CONSTRAINT fk_review_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_review_target FOREIGN KEY (target_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE(task_id, reviewer_id)
);

-- ─── Add image_url to portfolios ─────────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='portfolios' AND column_name='image_url') THEN
    ALTER TABLE portfolios ADD COLUMN image_url TEXT DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='portfolios' AND column_name='created_at') THEN
    ALTER TABLE portfolios ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
  END IF;
END $$;

COMMIT;
