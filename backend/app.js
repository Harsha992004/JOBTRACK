import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import dotenv from 'dotenv';
import jobRoutes from './routes/jobs.js';

dotenv.config();

const app = express();

// ---------- Security middleware ----------
app.use(helmet());

// Restrict CORS to known frontend origins (comma-separated in CORS_ORIGIN)
const corsOrigins = (process.env.CORS_ORIGIN ||
  'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: corsOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use(mongoSanitize({ replaceWith: '_' }));

// Rate limiting — configurable via RATE_LIMIT_MAX (requests per 15 min)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX || '300', 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'JobTrack API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/jobs', jobRoutes);

// ---------- Centralized error handling ----------
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: status === 500 ? 'Internal server error' : err.message,
  });
});

export default app;
