UPDATE users SET password_hash = '$2b$10$9SZIE14W0sXR1PP1IjIKXOLiW9Xu/8Vjo98xV9PNzxucWRHXZ2Bmy';
SELECT email, LEFT(password_hash, 20) as hash_preview FROM users;
