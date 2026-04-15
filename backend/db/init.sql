-- ProStart DB Schema + Seed Data
-- Run: psql -U postgres -d prostart_db -f backend/db/init.sql

BEGIN;

-- ─── Drop existing tables (clean slate) ─────────────────────
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS chat_participants CASCADE;
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS portfolios CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS task_difficulties CASCADE;
DROP TABLE IF EXISTS task_categories CASCADE;
DROP TABLE IF EXISTS mentors CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS admins CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS ranks CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ─── Roles ──────────────────────────────────────────────────
CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO roles (name) VALUES ('student'), ('mentor'), ('company'), ('admin');

-- ─── Ranks ──────────────────────────────────────────────────
CREATE TABLE ranks (
    rank_id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    min_experience INT NOT NULL DEFAULT 0
);

INSERT INTO ranks (name, min_experience) VALUES
  ('Начинающий 1', 0),
  ('Начинающий 2', 50),
  ('Начинающий 3', 100),
  ('Средний 1', 150),
  ('Средний 2', 200),
  ('Средний 3', 250),
  ('Продвинутый 1', 300),
  ('Продвинутый 2', 350),
  ('Продвинутый 3', 400);

-- ─── Users ──────────────────────────────────────────────────
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id INT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
);

-- ─── Admins ─────────────────────────────────────────────────
CREATE TABLE admins (
    admin_id INT PRIMARY KEY,
    CONSTRAINT fk_admins_user FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ─── Students ───────────────────────────────────────────────
CREATE TABLE students (
    student_id INT PRIMARY KEY,
    experience INT DEFAULT 0,
    level VARCHAR(50) DEFAULT 'Начинающий 1',
    CONSTRAINT fk_students_user FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ─── Companies ──────────────────────────────────────────────────
CREATE TABLE companies (
    company_id INT PRIMARY KEY,
    description TEXT DEFAULT '',
    website VARCHAR(255) DEFAULT '',
    location VARCHAR(200) DEFAULT '',
    CONSTRAINT fk_companies_user FOREIGN KEY (company_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ─── Mentors ────────────────────────────────────────────────
CREATE TABLE mentors (
    mentor_id INT PRIMARY KEY,
    expertise VARCHAR(255),
    description TEXT,
    CONSTRAINT fk_mentors_user FOREIGN KEY (mentor_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ─── Task Categories (hierarchical: parent → subcategories) ──
CREATE TABLE task_categories (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    parent_id INT REFERENCES task_categories(category_id) ON DELETE CASCADE,
    icon VARCHAR(30) DEFAULT '',
    sort_order INT DEFAULT 0
);

-- Parent categories
INSERT INTO task_categories (name, icon, sort_order) VALUES
  ('Разработка',         'code',     1),
  ('Дизайн',             'palette',  2),
  ('Маркетинг',          'megaphone',3),
  ('Тексты и контент',   'edit',     4),
  ('Видео и фото',       'video',    5),
  ('Аналитика и данные', 'chart',    6),
  ('Бизнес и управление','briefcase',7),
  ('Переводы',           'globe',    8),
  ('Инженерия и наука',  'cpu',      9),
  ('Образование',        'book',    10);

-- Subcategories: Разработка
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Фронтенд (React, Vue, Angular)',    1, 1), ('Бэкенд (Node.js, Python, Java)',   1, 2),
  ('Фулстек-разработка',                1, 3), ('Мобильная разработка (iOS/Android)',1, 4),
  ('Вёрстка (HTML/CSS)',                 1, 5), ('CMS и WordPress',                  1, 6),
  ('Разработка ботов и автоматизация',   1, 7), ('API и интеграции',                 1, 8),
  ('DevOps и CI/CD',                     1, 9), ('Тестирование (QA)',                1, 10),
  ('Игры и геймдев',                     1, 11),('Базы данных',                      1, 12),
  ('Блокчейн и Web3',                    1, 13),('Десктоп-приложения',               1, 14);

-- Subcategories: Дизайн
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('UI/UX дизайн',                       2, 1), ('Графический дизайн',               2, 2),
  ('Веб-дизайн',                         2, 3), ('Дизайн мобильных приложений',      2, 4),
  ('Логотипы и брендинг',                2, 5), ('Иллюстрации',                      2, 6),
  ('3D-моделирование',                   2, 7), ('Презентации и инфографика',        2, 8),
  ('Дизайн баннеров и рекламы',          2, 9), ('Motion-дизайн',                    2, 10);

-- Subcategories: Маркетинг
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('SEO-продвижение',                    3, 1), ('Контекстная реклама (PPC)',         3, 2),
  ('Таргетированная реклама',            3, 3), ('SMM и соцсети',                     3, 4),
  ('Email-маркетинг',                    3, 5), ('Контент-маркетинг',                3, 6),
  ('Influence-маркетинг',                3, 7), ('Маркетплейсы (Ozon, WB)',          3, 8),
  ('CRM и автоворонки',                  3, 9);

-- Subcategories: Тексты и контент
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Копирайтинг',                        4, 1), ('Рерайтинг',                        4, 2),
  ('SEO-тексты',                         4, 3), ('Сценарии',                          4, 4),
  ('Технические тексты',                 4, 5), ('Посты для соцсетей',               4, 6),
  ('Редактура и корректура',             4, 7), ('UX-тексты и интерфейсы',           4, 8);

-- Subcategories: Видео и фото
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Видеомонтаж',                        5, 1), ('Motion-графика',                   5, 2),
  ('Видеосъёмка',                        5, 3), ('Фотосъёмка',                       5, 4),
  ('Обработка фото',                     5, 5), ('Анимация',                          5, 6),
  ('Видео для соцсетей (Reels, TikTok)', 5, 7);

-- Subcategories: Аналитика
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Анализ данных',                      6, 1), ('Визуализация и дашборды',          6, 2),
  ('Machine Learning',                   6, 3), ('Парсинг и сбор данных',            6, 4),
  ('Бизнес-аналитика',                   6, 5), ('BI-системы (Tableau, Power BI)',   6, 6);

-- Subcategories: Бизнес
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Управление проектами',               7, 1), ('Бизнес-планы',                    7, 2),
  ('Финансовый анализ',                  7, 3), ('HR и рекрутинг',                   7, 4),
  ('Юридические услуги',                 7, 5), ('Бухгалтерия',                      7, 6);

-- Subcategories: Переводы
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Английский язык',                    8, 1), ('Немецкий язык',                    8, 2),
  ('Французский язык',                   8, 3), ('Китайский язык',                   8, 4),
  ('Технический перевод',                8, 5), ('Литературный перевод',             8, 6),
  ('Локализация ПО',                     8, 7);

-- Subcategories: Инженерия
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('САПР (AutoCAD, SolidWorks)',         9, 1), ('Электроника и IoT',               9, 2),
  ('Научные исследования',              9, 3), ('Архитектура и строительство',       9, 4),
  ('Математическое моделирование',       9, 5);

-- Subcategories: Образование
INSERT INTO task_categories (name, parent_id, sort_order) VALUES
  ('Создание курсов',                   10, 1), ('Репетиторство',                   10, 2),
  ('Методические материалы',            10, 3), ('Вебинары и тренинги',             10, 4);

-- ─── Task Difficulties ──────────────────────────────────────
CREATE TABLE task_difficulties (
    difficulty_id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO task_difficulties (name) VALUES
  ('Легчайший'), ('Легкий'), ('Средний'), ('Сложный');

-- ─── Tasks ──────────────────────────────────────────────────────
CREATE TABLE tasks (
    task_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    company_id INT NOT NULL,
    category_id INT,
    difficulty_id INT,
    status VARCHAR(50) DEFAULT 'Open',
    assigned_to INT,
    deadline DATE,
    budget NUMERIC(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tasks_company FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT fk_tasks_assigned FOREIGN KEY (assigned_to) REFERENCES students(student_id),
    CONSTRAINT fk_tasks_category FOREIGN KEY (category_id) REFERENCES task_categories(category_id),
    CONSTRAINT fk_tasks_difficulty FOREIGN KEY (difficulty_id) REFERENCES task_difficulties(difficulty_id)
);

-- ─── Applications ───────────────────────────────────────────
CREATE TABLE applications (
    application_id SERIAL PRIMARY KEY,
    task_id INT NOT NULL,
    student_id INT NOT NULL,
    about_me TEXT DEFAULT '',
    approach TEXT DEFAULT '',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_task FOREIGN KEY (task_id) REFERENCES tasks(task_id) ON DELETE CASCADE,
    CONSTRAINT fk_app_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    UNIQUE(task_id, student_id)
);

-- ─── Chats ──────────────────────────────────────────────────
CREATE TABLE chats (
    chat_id SERIAL PRIMARY KEY,
    task_id INT,
    chat_type VARCHAR(50) DEFAULT 'direct',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chats_task FOREIGN KEY (task_id) REFERENCES tasks(task_id) ON DELETE SET NULL
);

CREATE TABLE chat_participants (
    id SERIAL PRIMARY KEY,
    chat_id INT NOT NULL,
    user_id INT NOT NULL,
    CONSTRAINT fk_cp_chat FOREIGN KEY (chat_id) REFERENCES chats(chat_id) ON DELETE CASCADE,
    CONSTRAINT fk_cp_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE(chat_id, user_id)
);

CREATE TABLE messages (
    message_id SERIAL PRIMARY KEY,
    chat_id INT NOT NULL,
    sender_id INT NOT NULL,
    text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_msg_chat FOREIGN KEY (chat_id) REFERENCES chats(chat_id) ON DELETE CASCADE,
    CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ─── Portfolios ─────────────────────────────────────────────────
CREATE TABLE portfolios (
    portfolio_id SERIAL PRIMARY KEY,
    student_id INT NOT NULL,
    title VARCHAR(200),
    description TEXT,
    url TEXT,
    image_url TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_portfolio_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

-- ─── Reviews ────────────────────────────────────────────────────
CREATE TABLE reviews (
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

-- ═════════════════════════════════════════════════════════════
-- SEED DATA
-- ═════════════════════════════════════════════════════════════

-- Passwords: all 'password' → bcrypt hash
-- $2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ12 is a placeholder
-- We'll use a real bcrypt hash for 'password'
-- bcrypt("password", 10) = $2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC
-- (standard test hash)

INSERT INTO users (name, email, password_hash, role_id) VALUES
  ('Иван Студентов', 'student@test.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC', 1),
  ('Мария Ментор', 'mentor@test.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC', 2),
  ('ООО "ТехноСтарт"', 'company@test.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC', 3),
  ('Алексей Кодман', 'alexei@test.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC', 2),
  ('Администратор', 'admin@test.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PQm2Pro8xEDnBGBCz3GaC', 4);

INSERT INTO students (student_id, experience, level) VALUES (1, 150, 'Начинающий 2');
INSERT INTO companies (company_id) VALUES (3);
INSERT INTO mentors (mentor_id, expertise) VALUES (2, 'UI/UX Design'), (4, 'Web Development');
INSERT INTO admins (admin_id) VALUES (5);

-- Tasks (category_id: 1=Web Dev, 2=UI/UX, 3=Marketing, 4=Data Science)
--       (difficulty_id: 1=Легчайший, 2=Легкий, 3=Средний, 4=Сложный)
INSERT INTO tasks (title, description, company_id, category_id, difficulty_id, status) VALUES
  ('Разработка лендинга для SaaS-продукта',
   'Требуется создать адаптивный лендинг с чистым кодом и современным дизайном. Необходимо использовать HTML5, CSS3 и JavaScript. Желательно знание SCSS и опыт работы с Figma-макетами.',
   3, 1, 2, 'Open'),

  ('Прототипирование мобильного приложения',
   'Создание кликабельного прототипа в Figma для нового мобильного приложения. Нужен опыт работы с компонентами, auto-layout и прототипированием взаимодействий.',
   3, 2, 3, 'In Progress'),

  ('SEO-оптимизация и контент-маркетинг',
   'Анализ текущего SEO-состояния сайта, составление семантического ядра и написание оптимизированных текстов для посадочных страниц.',
   3, 3, 1, 'Open');

-- Assign task 2 to student 1
UPDATE tasks SET assigned_to = 1 WHERE task_id = 2;

-- Application for task 2
INSERT INTO applications (task_id, student_id, about_me, approach, applied_at) VALUES
  (2, 1,
   'Имею опыт работы с Figma и прототипированием интерфейсов.',
   'Начну с анализа ТЗ, затем создам wireframes и финальный прототип с анимациями.',
   NOW() - INTERVAL '1 day');

-- Chat for task 2
INSERT INTO chats (task_id, chat_type) VALUES (2, 'task');
INSERT INTO chat_participants (chat_id, user_id) VALUES (1, 1), (1, 3);
INSERT INTO messages (chat_id, sender_id, text, created_at) VALUES
  (1, 3, 'Здравствуйте, Иван! У вас отличный отклик по задаче #2.', NOW() - INTERVAL '1 hour'),
  (1, 1, 'Спасибо! Я готов приступить к работе.', NOW() - INTERVAL '30 minutes');

COMMIT;
