SET client_encoding = 'UTF8';

-- Fix sequence to continue from current max
SELECT setval('task_categories_category_id_seq', (SELECT MAX(category_id) FROM task_categories));

-- Add new categories
INSERT INTO task_categories (name) VALUES
  ('Мобильная разработка'),
  ('Графический дизайн'),
  ('Копирайтинг и тексты'),
  ('SEO-продвижение'),
  ('Тестирование (QA)'),
  ('Видео и анимация'),
  ('SMM и соцсети'),
  ('3D-моделирование'),
  ('Переводы'),
  ('Бизнес-аналитика');

SELECT category_id, name FROM task_categories ORDER BY category_id;
