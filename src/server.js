import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

dotenv.config();

// Routes
import authRoutes    from './routes/auth.js';
import copilotRoutes from './routes/copilot.js';
import courseRoutes  from './routes/courses.js';
import adminRoutes   from './routes/admin.js';

// Middleware
import { globalLimiter } from './middleware/rateLimiter.js';

const app  = express();
const PORT = process.env.PORT || 3001;
const isProd = process.env.NODE_ENV === 'production';

// ── Security Headers ──────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://autospex-ivory.vercel.app',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: ${origin}`));
    }
  },
  methods:     ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body Parser ───────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ── Logging ───────────────────────────────────────────────────
app.use(morgan(isProd ? 'combined' : 'dev'));

// ── Global Rate Limiter ───────────────────────────────────────
app.use(globalLimiter);

// ── Trust proxy ───────────────────────────────────────────────
app.set('trust proxy', 1);

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/copilot', copilotRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/admin',   adminRoutes);

// ── Health Check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status:  'ok',
    version: '2.0.0',
    env:     process.env.NODE_ENV,
    time:    new Date().toISOString(),
  });
});

// ── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found.` });
});

// ── Global Error Handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[unhandled error]', err);
  res.status(500).json({
    error: isProd ? 'Internal server error.' : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════╗
║   🤖 AutoSpex Backend v2.0 — RUNNING    ║
║   Port:  ${PORT}                           ║
║   Env:   ${process.env.NODE_ENV || 'development'}                 ║
║   DB:    Supabase ✓                      ║
║   Media: Cloudinary ✓                   ║
║   AI:    llama-3.3-70b • live ✓          ║
╚══════════════════════════════════════════╝
  `);
});