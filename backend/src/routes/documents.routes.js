import { Router } from 'express';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { db, UPLOADS_DIR } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

// GET /api/documents/:docId/file — download protegido.
// Investidor só acessa documentos da própria aplicação; analista acessa todos.
router.get('/:docId/file', (req, res) => {
  const doc = db.prepare(`
    SELECT d.*, a.user_id FROM documents d
    JOIN applications a ON a.id = d.application_id
    WHERE d.id = ?
  `).get(req.params.docId);

  if (!doc) return res.status(404).json({ error: 'not_found' });
  if (req.user.role === 'investidor' && doc.user_id !== req.user.id) {
    return res.status(403).json({ error: 'forbidden' });
  }
  const path = join(UPLOADS_DIR, doc.stored_path);
  if (!existsSync(path)) return res.status(404).json({ error: 'file_missing' });
  res.download(path, doc.file_name);
});

export default router;
