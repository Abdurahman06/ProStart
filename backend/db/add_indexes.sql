-- Performance indexes for hot queries. Safe to run multiple times.
BEGIN;

CREATE INDEX IF NOT EXISTS idx_users_role_id            ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_last_seen          ON users(last_seen);

CREATE INDEX IF NOT EXISTS idx_tasks_company_id         ON tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status             ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to        ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_category_id        ON tasks(category_id);
CREATE INDEX IF NOT EXISTS idx_tasks_difficulty_id      ON tasks(difficulty_id);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at         ON tasks(created_at);

CREATE INDEX IF NOT EXISTS idx_applications_task_id     ON applications(task_id);
CREATE INDEX IF NOT EXISTS idx_applications_student_id  ON applications(student_id);

CREATE INDEX IF NOT EXISTS idx_chats_task_id            ON chats(task_id);
CREATE INDEX IF NOT EXISTS idx_chat_participants_user_id ON chat_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_participants_chat_id ON chat_participants(chat_id);

CREATE INDEX IF NOT EXISTS idx_messages_chat_id_created_at ON messages(chat_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id       ON messages(sender_id);

CREATE INDEX IF NOT EXISTS idx_reviews_target_id        ON reviews(target_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_offers_mentor_id ON mentorship_offers(mentor_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_offers_task_id   ON mentorship_offers(task_id);

CREATE INDEX IF NOT EXISTS idx_task_attachments_task_id ON task_attachments(task_id);
CREATE INDEX IF NOT EXISTS idx_portfolios_student_id    ON portfolios(student_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id    ON notifications(user_id);

COMMIT;
