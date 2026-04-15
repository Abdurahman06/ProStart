-- Migration: Add Deal Process fields to Tasks
ALTER TABLE tasks ADD COLUMN started_at TIMESTAMP;
ALTER TABLE tasks ADD COLUMN submitted_at TIMESTAMP;
ALTER TABLE tasks ADD COLUMN instructions TEXT;
ALTER TABLE tasks ADD COLUMN work_result TEXT;
ALTER TABLE tasks ADD COLUMN revision_notes TEXT;

-- Update existing tasks to have a valid status if needed
-- (Assuming current tasks are either 'Open', 'In Progress' or 'Completed')
-- We'll keep them as is for now.
