import express from 'express';
import cors from 'cors';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { ensureSeed, ensureDemoCases } from './seed.js';
import authRoutes from './routes/auth.routes.js';
import onboardingRoutes from './routes/onboarding.routes.js';
import analystRoutes from './routes/analyst.routes.js';
import documentsRoutes from './routes/documents.routes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'glina-onboarding-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/analyst', analystRoutes);
app.use('/api/documents', documentsRoutes);

// Rota de API desconhecida → 404 JSON (antes do catch-all do front).
app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));

// Serve o frontend compilado em produção, se `frontend/dist` existir.
const dist = join(__dirname, '..', '..', 'frontend', 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(join(dist, 'index.html')));
}

// Tratamento central de erros (inclusive erros do multer/express).
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[erro]', err.message || err);
  res.status(500).json({ error: 'internal_error' });
});

ensureSeed();
ensureDemoCases();

app.listen(config.port, () => {
  console.log(`✓ API Glina Onboarding — http://localhost:${config.port}`);
  console.log('  Credenciais demo: analista@glina.demo / glina123 · marina@exemplo.teste / glina123');
});
