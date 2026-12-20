import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes';
import shopRoutes from './routes/shop.routes';
import adminRoutes from './routes/admin.routes';
import { errorHandler } from './middleware/errorHandler';
import { UPLOAD_DIR } from './middleware/upload';
import { pool } from './db/pool';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true })); // used when client and API are on different domains
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use('/api/auth', authRoutes);
app.use('/api', shopRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

const port = Number(process.env.PORT) || 4000;

// Adds the product photo and "removed" columns if your database was created before they existed.
pool
  .query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;
          ALTER TABLE products ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;`)
  .catch((err) => console.error('Could not update the products table:', err.message))
  .finally(() => app.listen(port, () => console.log(`Coda API running on http://localhost:${port}`)));
