import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { db, nowIso } from '../db.js';
import { hashPassword, verifyPassword, signToken, requireAuth } from '../auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

// POST /api/auth/register  { email, password, name, role }
router.post('/register', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const name = String(req.body.name || '').trim();
  const role = req.body.role === 'analista' ? 'analista' : 'investidor';

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_email' });
  if (password.length < 6) return res.status(400).json({ error: 'weak_password' });
  if (name.length < 2) return res.status(400).json({ error: 'invalid_name' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'email_taken' });

  const hash = hashPassword(password);
  const info = db.prepare('INSERT INTO users (email, password_hash, role, name, created_at) VALUES (?,?,?,?,?)')
    .run(email, hash, role, name || email.split('@')[0], nowIso());

  const user = db.prepare('SELECT id, email, role, name FROM users WHERE id = ?').get(info.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user) });
});

// POST /api/auth/login  { email, password }
router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/demo  { role }
// Acesso de demonstração em 1 clique (edital 9.2-A d): o avaliador não cria conta nem
// informa dados. Investidor: cria uma conta descartável e isolada por visitante, para que
// avaliadores simultâneos não interfiram entre si. Analista: entra na conta fictícia do analista.
router.post('/demo', (req, res) => {
  const role = req.body.role === 'analista' ? 'analista' : 'investidor';
  let user;
  if (role === 'analista') {
    user = db.prepare('SELECT * FROM users WHERE email = ?').get('analista@glina.demo');
    if (!user) return res.status(500).json({ error: 'demo_unavailable' });
  } else {
    const id = randomUUID().slice(0, 8);
    const email = `visitante-${id}@demo.teste`;
    const info = db.prepare('INSERT INTO users (email, password_hash, role, name, created_at) VALUES (?,?,?,?,?)')
      .run(email, hashPassword(randomUUID()), 'investidor', `Visitante TESTE ${id}`, nowIso());
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
