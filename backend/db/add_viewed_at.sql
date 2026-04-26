-- Track when the company first viewed each application.
BEGIN;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMP NULL;
CREATE INDEX IF NOT EXISTS idx_applications_viewed_at ON applications(viewed_at);
COMMIT;
