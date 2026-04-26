// Hits GET /api/chats?investigate=9 as admin user_id=9 and prints the JSON.
require('dotenv').config();
const jwt = require('jsonwebtoken');

(async () => {
  const adminUserId = 9;
  const token = jwt.sign({ userId: adminUserId, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const res = await fetch('http://localhost:3000/api/chats?investigate=9', {
    headers: { Authorization: 'Bearer ' + token }
  });
  const data = await res.json();
  console.log(`Status: ${res.status}, returned ${Array.isArray(data) ? data.length : 'non-array'} chats`);
  if (Array.isArray(data)) {
    data.forEach(c => {
      console.log(`  chat_id=${c.id} task_id=${c.taskId ?? '-'} type=${c.chatType} participants=${JSON.stringify(c.participants)}`);
    });
  } else {
    console.log(data);
  }
})();
