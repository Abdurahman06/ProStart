-- Support tickets layered on top of existing chats. Safe to re-run.
BEGIN;

CREATE TABLE IF NOT EXISTS support_tickets (
  ticket_id           SERIAL PRIMARY KEY,
  user_id             INT  NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  chat_id             INT  NOT NULL REFERENCES chats(chat_id) ON DELETE CASCADE,
  subject             VARCHAR(200) NOT NULL,
  category            VARCHAR(40)  NOT NULL DEFAULT 'other',
  priority            VARCHAR(20)  NOT NULL DEFAULT 'normal',
  status              VARCHAR(20)  NOT NULL DEFAULT 'open',
  assigned_admin_id   INT  REFERENCES users(user_id) ON DELETE SET NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  first_response_at   TIMESTAMP NULL,
  closed_at           TIMESTAMP NULL,
  CONSTRAINT support_tickets_chat_unique UNIQUE (chat_id),
  CONSTRAINT support_tickets_status_chk CHECK (status IN ('open','in_progress','awaiting_user','closed')),
  CONSTRAINT support_tickets_priority_chk CHECK (priority IN ('low','normal','high','urgent'))
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id          ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_admin   ON support_tickets(assigned_admin_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status           ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at       ON support_tickets(created_at);

COMMIT;
