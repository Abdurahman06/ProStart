-- Link a support ticket to a specific task it complains about. Optional.
BEGIN;
ALTER TABLE support_tickets
  ADD COLUMN IF NOT EXISTS related_task_id INT NULL REFERENCES tasks(task_id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_support_tickets_related_task ON support_tickets(related_task_id);
COMMIT;
