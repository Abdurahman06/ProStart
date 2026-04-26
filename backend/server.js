require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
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
const supportRoutes = require('./routes/support');
const pool = require('./db/pool');

const app = express();
const server = http.createServer(app);

const defaultOrigins = [
  'http://localhost:5173', 'http://localhost:3000',
  'http://127.0.0.1:5173', 'http://127.0.0.1:3000',
];
const allowedOrigins = (process.env.ALLOWED_ORIGINS?.split(',').map(s => s.trim()).filter(Boolean)) || defaultOrigins;

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const PORT = process.env.PORT || 3000;

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true); // allow curl / server-to-server
    if (allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Socket.IO JWT authentication ────────────────────────────────────
// Verify token in handshake; userId is taken ONLY from verified JWT,
// never from client-sent `join` payload.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token
    || socket.handshake.query?.token
    || (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return next(new Error('Unauthorized'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.userId = decoded.userId;
    socket.data.role = decoded.role;
    next();
  } catch (err) {
    next(new Error('Unauthorized'));
  }
});

// Real-time Presence & Typing
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  const authUserId = socket.data.userId;

  socket.on('join', async () => {
    socket.join(authUserId.toString());
    onlineUsers.set(authUserId, socket.id);
    await pool.query('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE user_id = $1', [authUserId]);
    io.emit('presence', { userId: authUserId, status: 'online' });
  });

  socket.on('typing', ({ chatId, isTyping }) => {
    // userId is taken from the verified token — clients cannot spoof it
    socket.broadcast.emit('typing', { chatId, userId: authUserId, isTyping });
  });

  socket.on('disconnect', async () => {
    if (authUserId) {
      onlineUsers.delete(authUserId);
      await pool.query('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE user_id = $1', [authUserId]);
      io.emit('presence', { userId: authUserId, status: 'offline', lastSeen: new Date() });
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
app.use('/api/support', supportRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

server.listen(PORT, () => {
  console.log(`ProStart API with Real-time running on http://localhost:${PORT}`);
});
