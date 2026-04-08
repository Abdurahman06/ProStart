-- Consolidate to 10 broad categories
BEGIN;

-- First update tasks that reference categories we'll merge/delete
-- category 4 (Графический дизайн) -> merge into 3 (will become Дизайн)
UPDATE tasks SET category_id = 3 WHERE category_id = 4;
-- category 12 (3D-моделирование) -> merge into new Дизайн (3)
UPDATE tasks SET category_id = 3 WHERE category_id = 12;
-- category 14 (Бизнес-аналитика) -> merge into 8 (Анализ данных)
UPDATE tasks SET category_id = 8 WHERE category_id = 14;

-- Delete categories we're removing
DELETE FROM task_categories WHERE category_id IN (4, 12, 14);

-- Rename existing ones to final names
UPDATE task_categories SET name = 'Дизайн' WHERE category_id = 3;

-- Final state (11 categories):
-- 1  Веб-разработка
-- 2  Мобильная разработка
-- 3  Дизайн
-- 5  Маркетинг и реклама
-- 6  Копирайтинг и тексты
-- 7  SEO-продвижение
-- 8  Анализ данных
-- 9  Тестирование (QA)
-- 10 Видео и анимация
-- 11 SMM и соцсети
-- 13 Переводы

-- Update task 2 which was UI/UX (category 2 -> now should be Дизайн = 3)
-- Actually task 2 uses category_id=2 which is Мобильная разработка, that's fine

SELECT setval('task_categories_category_id_seq', (SELECT MAX(category_id) FROM task_categories));

COMMIT;
