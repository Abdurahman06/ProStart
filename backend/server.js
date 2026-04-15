require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const tasksRoutes = require('./routes/tasks');
const chatsRoutes = require('./routes/chats');
const adminRoutes = require('./routes/admin');
const reviewsRoutes = require('./routes/reviews');
const paymentsRoutes = require('./routes/payments');
const mentorshipRoutes = require('./routes/mentorship');
const { router: notificationRoutes } = require('./routes/notifications');
const pool = require('./db/pool');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Real-time Presence & Typing
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  socket.on('join', async (userId) => {
    socket.userId = userId;
    socket.join(userId.toString());
    onlineUsers.set(userId, socket.id);
    await pool.query('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE user_id = $1', [userId]);
    io.emit('presence', { userId, status: 'online' });
  });

  socket.on('typing', ({ chatId, userId, isTyping }) => {
    socket.broadcast.emit('typing', { chatId, userId, isTyping });
  });

  socket.on('disconnect', async () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      await pool.query('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE user_id = $1', [socket.userId]);
      io.emit('presence', { userId: socket.userId, status: 'offline', lastSeen: new Date() });
    }
  });
});

// Middleware to inject io into routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/chats', chatsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/mentorship', mentorshipRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

server.listen(PORT, () => {
  console.log(`ProStart API with Real-time running on http://localhost:${PORT}`);
});
