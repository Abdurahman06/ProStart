-- ProStart DB Migration v3 — Advanced Categories with Subcategories
-- Run: psql -U postgres -d prostart_db -f backend/db/migrate_v3.sql

BEGIN;

-- ─── Add parent_id for subcategories ─────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='task_categories' AND column_name='parent_id') THEN
    ALTER TABLE task_categories ADD COLUMN parent_id INT REFERENCES task_categories(category_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='task_categories' AND column_name='icon') THEN
    ALTER TABLE task_categories ADD COLUMN icon VARCHAR(30) DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='task_categories' AND column_name='sort_order') THEN
    ALTER TABLE task_categories ADD COLUMN sort_order INT DEFAULT 0;
  END IF;
END $$;

-- ─── Remove old categories safely ────────────────────────────
-- First update tasks that reference old categories to NULL
UPDATE tasks SET category_id = NULL WHERE category_id IS NOT NULL;

-- Delete old categories
DELETE FROM task_categories;

-- Reset sequence
ALTER SEQUENCE task_categories_category_id_seq RESTART WITH 1;

-- ─── Insert comprehensive freelance categories ──────────────
-- Parent categories (parent_id = NULL)
INSERT INTO task_categories (name, icon, sort_order) VALUES
  ('Разработка',        'code',     1),
  ('Дизайн',            'palette',  2),
  ('Маркетинг',         'megaphone',3),
  ('Тексты и контент',  'edit',     4),
  ('Видео и фото',      'video',    5),
  ('Аналитика и данные', 'chart',   6),
  ('Бизнес и управление','briefcase',7),
  ('Переводы',          'globe',    8),
  ('Инженерия и наука', 'cpu',      9),
  ('Образование',       'book',    10);

-- ─── Subcategories ───────────────────────────────────────────

-- 1. Разработка (id=1)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Фронтенд (React, Vue, Angular)',         1, 1),
  ('Бэкенд (Node.js, Python, Java)',         1, 2),
  ('Фулстек-разработка',                     1, 3),
  ('Мобильная разработка (iOS/Android)',      1, 4),
  ('Вёрстка (HTML/CSS)',                      1, 5),
  ('CMS и WordPress',                         1, 6),
  ('Разработка ботов и автоматизация',        1, 7),
  ('API и интеграции',                        1, 8),
  ('DevOps и CI/CD',                          1, 9),
  ('Тестирование (QA)',                       1, 10),
  ('Игры и геймдев',                          1, 11),
  ('Базы данных',                             1, 12),
  ('Блокчейн и Web3',                         1, 13),
  ('Десктоп-приложения',                      1, 14);

-- 2. Дизайн (id=2)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('UI/UX дизайн',                            2, 1),
  ('Графический дизайн',                      2, 2),
  ('Веб-дизайн',                              2, 3),
  ('Дизайн мобильных приложений',             2, 4),
  ('Логотипы и брендинг',                     2, 5),
  ('Иллюстрации',                             2, 6),
  ('3D-моделирование',                        2, 7),
  ('Презентации и инфографика',               2, 8),
  ('Дизайн баннеров и рекламы',               2, 9),
  ('Motion-дизайн',                            2, 10);

-- 3. Маркетинг (id=3)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('SEO-продвижение',                          3, 1),
  ('Контекстная реклама (PPC)',                3, 2),
  ('Таргетированная реклама',                  3, 3),
  ('SMM и соцсети',                            3, 4),
  ('Email-маркетинг',                          3, 5),
  ('Контент-маркетинг',                        3, 6),
  ('Influence-маркетинг',                      3, 7),
  ('Маркетплейсы (Ozon, WB)',                 3, 8),
  ('CRM и автоворонки',                        3, 9);

-- 4. Тексты и контент (id=4)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Копирайтинг',                              4, 1),
  ('Рерайтинг',                                4, 2),
  ('SEO-тексты',                               4, 3),
  ('Сценарии',                                 4, 4),
  ('Технические тексты',                       4, 5),
  ('Посты для соцсетей',                       4, 6),
  ('Редактура и корректура',                   4, 7),
  ('UX-тексты и интерфейсы',                   4, 8);

-- 5. Видео и фото (id=5)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Видеомонтаж',                              5, 1),
  ('Motion-графика',                           5, 2),
  ('Видеосъёмка',                              5, 3),
  ('Фотосъёмка',                               5, 4),
  ('Обработка фото',                           5, 5),
  ('Анимация',                                 5, 6),
  ('Видео для соцсетей (Reels, TikTok)',      5, 7);

-- 6. Аналитика и данные (id=6)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Анализ данных',                            6, 1),
  ('Визуализация и дашборды',                  6, 2),
  ('Machine Learning',                         6, 3),
  ('Парсинг и сбор данных',                    6, 4),
  ('Бизнес-аналитика',                         6, 5),
  ('BI-системы (Tableau, Power BI)',           6, 6);

-- 7. Бизнес и управление (id=7)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Управление проектами',                     7, 1),
  ('Бизнес-планы',                             7, 2),
  ('Финансовый анализ',                        7, 3),
  ('HR и рекрутинг',                           7, 4),
  ('Юридические услуги',                       7, 5),
  ('Бухгалтерия',                              7, 6);

-- 8. Переводы (id=8)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Английский язык',                          8, 1),
  ('Немецкий язык',                            8, 2),
  ('Французский язык',                         8, 3),
  ('Китайский язык',                           8, 4),
  ('Технический перевод',                      8, 5),
  ('Литературный перевод',                     8, 6),
  ('Локализация ПО',                           8, 7);

-- 9. Инженерия и наука (id=9)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('САПР (AutoCAD, SolidWorks)',              9, 1),
  ('Электроника и IoT',                       9, 2),
  ('Научные исследования',                    9, 3),
  ('Архитектура и строительство',             9, 4),
  ('Математическое моделирование',             9, 5);

-- 10. Образование (id=10)
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Создание курсов',                         10, 1),
  ('Репетиторство',                           10, 2),
  ('Методические материалы',                  10, 3),
  ('Вебинары и тренинги',                     10, 4);

COMMIT;
