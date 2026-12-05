import { Router } from 'express';
import { db, nowIso } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { askVault, lastOkDoc } from '../domain.js';
import { addEvent, serializeApplication, getDocuments } from '../service.js';

const router = Router();
router.use(requireAuth, requireRole('analista'));

const SUBMITTED = ['enviado', 'em análise', 'pendência', 'concluído'];

// GET /api/analyst/cases — casos enviados (não rascunho).
router.get('/cases', (_req, res) => {
  const placeholders = SUBMITTED.map(() => '?').join(',');
  const rows = db.prepare(`
    SELECT a.id, a.profile, a.state, a.step, a.nome, a.updated_at, u.name AS owner_name, u.email AS owner_email
    FROM applications a
    JOIN users u ON u.id = a.user_id
    WHERE a.state IN (${placeholders})
    ORDER BY a.updated_at DESC
  `).all(...SUBMITTED);
  res.json({ cases: rows });
});

// GET /api/analyst/cases/:id
router.get('/cases/:id', (req, res) => {
  const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
  if (!app) return res.status(404).json({ error: 'not_found' });
  const owner = db.prepare('SELECT name, email FROM users WHERE id = ?').get(app.user_id);
  res.json({ application: { ...serializeApplication(app.id), owner } });
});

// POST /api/analyst/cases/:id/decide  { action: 'ok' | 'pend' }
router.post('/cases/:id/decide', (req, res) => {
  const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
  if (!app) return res.status(404).json({ error: 'not_found' });

  const action = req.body.action;
  if (action === 'ok') {
    db.prepare('UPDATE applications SET state = ?, updated_at = ? WHERE id = ?').run('concluído', nowIso(), app.id);
    addEvent(app.id, 'Analista', 'analyst.approved');
  } else if (action === 'pend') {
    db.prepare('UPDATE applications SET state = ?, updated_at = ? WHERE id = ?').run('pendência', nowIso(), app.id);
    addEvent(app.id, 'Analista', 'analyst.requested_new_proof');
  } else {
    return res.status(400).json({ error: 'invalid_action' });
  }
  res.json({ application: serializeApplication(app.id) });
});

// POST /api/analyst/cases/:id/ask  { question }
router.post('/cases/:id/ask', (req, res) => {
  const app = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
  if (!app) return res.status(404).json({ error: 'not_found' });

  const docs = getDocuments(app.id);
  const dc = { origem: app.origem };
  const answer = askVault(String(req.body.question || ''), docs, dc);
  res.json({ answer });
});

export default router;
