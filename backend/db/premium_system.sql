-- Add premium fields to students
ALTER TABLE students ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS premium_until TIMESTAMP;

-- Create index on applications for performance
CREATE INDEX IF NOT EXISTS idx_applications_student_id ON applications(student_id);
