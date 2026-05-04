/**
 * server.js — Application entry point (Prisma version)
 *
 * Changes from Mongoose version:
 *   • Removed connectDB() — Prisma connects lazily on first query
 *   • Added prisma.$connect() on startup for early health feedback
 *   • Added graceful shutdown: prisma.$disconnect() on SIGINT/SIGTERM
 *
 * Everything else (middleware, routes, rate-limiting) is UNCHANGED.
 */

const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const prisma         = require('./lib/prisma');
const errorHandler   = require('./middleware/errorHandler');
const authRoutes     = require('./routes/authRoutes');
const requestRoutes  = require('./routes/requestRoutes');
const userRoutes     = require('./routes/userRoutes');

// ─── Initialise App ──────────────────────────────────────────────────────────
const app = express();

// ─── Security Middleware ─────────────────────────────────────────────────────
app.use(helmet());

app.use(cors({
  origin     : process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

// 100 requests / 15 min per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max     : 100,
  message : { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// ─── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logging ─────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'WorkflowOS API is running ✅ (SQLite/Prisma)' });
});

// ─── API Routes ──────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/users',    userRoutes);

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Eagerly connect to verify the SQLite file is accessible
    await prisma.$connect();
    console.log('✅ SQLite database connected (Prisma)');

    app.listen(PORT, () => {
      console.log(`\n🚀 WorkflowOS server running on port ${PORT} [${process.env.NODE_ENV}]`);
    });
  } catch (error) {
    console.error('❌ Failed to connect to database:', error.message);
    process.exit(1);
  }
};

startServer();

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
const shutdown = async (signal) => {
  console.log(`\n${signal} received — closing database connection…`);
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
