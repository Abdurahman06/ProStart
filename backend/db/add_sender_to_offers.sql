ALTER TABLE mentorship_offers ADD COLUMN sender_id INTEGER;
UPDATE mentorship_offers SET sender_id = student_id WHERE sender_id IS NULL; -- Default old ones to student
