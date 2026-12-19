import express from 'express';
import cors from 'cors';
import { config, assertConfig } from './config.js';
import authRoutes from './routes/auth.js';
import meRoutes from './routes/me.js';
import publicRoutes from './routes/public.js';

assertConfig();

const app = express();

/** Exact origins, or `*.` wildcards such as https://*.vercel.app. */
function originAllowed(origin) {
  return config.corsOrigins.some((allowed) => {
    if (allowed === origin) return true;
    if (!allowed.includes('*')) return false;
    const pattern = new RegExp(
      `^${allowed.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^.]*')}$`,
    );
    return pattern.test(origin);
  });
}

app.use(cors({ origin: (origin, cb) => cb(null, !origin || originAllowed(origin)) }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'card-api' }));

app.use('/api', authRoutes); // /auth/*, /slugs/:slug
app.use('/api/public', publicRoutes); // what the tapped phone talks to
app.use('/api/me', meRoutes); // signed-in owner

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(config.port, () => {
  console.log(`Card API listening on http://localhost:${config.port}`);
});
