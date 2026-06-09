import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { loadSecrets } from './secrets';
import { getPool } from './db/pool';
import authRoutes from './routes/auth';
import encounterRoutes from './routes/encounters';
import adminRoutes from './routes/admin';
import icd10Routes from './routes/icd10';
import templateRoutes from './routes/templates';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Minimal cookie parser (avoids extra dependency)
app.use((req, _res, next) => {
  const cookieHeader = req.headers.cookie || '';
  req.cookies = cookieHeader.split(';').reduce((acc: Record<string, string>, cookie) => {
    const [key, val] = cookie.trim().split('=');
    if (key) acc[key.trim()] = decodeURIComponent(val || '');
    return acc;
  }, {});
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/encounters', encounterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/icd10', icd10Routes);
app.use('/api/templates', templateRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Boot sequence: secrets first, then DB pool, then listen
async function boot() {
  try {
    await loadSecrets();
    getPool(); // initializes pg connection pool (singleton)
    app.listen(PORT, () => {
      console.log(`ClinicalScribe API listening on :${PORT} [${process.env.NODE_ENV || 'development'}]`);
    });
  } catch (err) {
    console.error('Fatal boot error:', err);
    process.exit(1);
  }
}

boot();
export default app;
