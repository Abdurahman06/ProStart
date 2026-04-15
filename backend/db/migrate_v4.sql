-- ProStart DB Migration v4 — Advanced Rank & Difficulty System
-- Run: psql -U postgres -d prostart_db -f backend/db/migrate_v4.sql

BEGIN;

-- ─── Expand Task Difficulties ──────────────────────────────
TRUNCATE task_difficulties CASCADE;
ALTER SEQUENCE task_difficulties_difficulty_id_seq RESTART WITH 1;

INSERT INTO task_difficulties (name) VALUES
  ('Начальный'),        -- 1
  ('Элементарный'),     -- 2
  ('Базовый'),          -- 3
  ('Средний'),          -- 4
  ('Повышенный'),       -- 5
  ('Высокий'),          -- 6
  ('Сложный'),          -- 7
  ('Экспертный');       -- 8

-- Update existing tasks to safe default (Diff 1)
UPDATE tasks SET difficulty_id = 1;

COMMIT;
