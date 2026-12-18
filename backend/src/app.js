const express = require('express');
const cors = require('cors');
const { NODE_ENV, FRONTEND_ORIGIN } = require('./config/env');
const { query } = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const workRoutes = require('./routes/workRoutes');
const debateRoutes = require('./routes/debateRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');

const app = express();

app.use(cors(NODE_ENV === 'production' ? { origin: FRONTEND_ORIGIN || false } : undefined));
app.use(express.json());
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/works', workRoutes);
app.use('/api/debates', debateRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/push', require('./routes/pushRoutes'));
app.use('/api/messages', messageRoutes);

app.get('/health', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await query('SELECT 1');
    return res.status(200).json({ status: 'ok' });
  } catch {
    return res.status(503).json({ status: 'unavailable' });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  return res.status(500).json({ message: 'Error interno del servidor.' });
});

module.exports = app;
