import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';
import { db, nowIso, UPLOADS_DIR, rowToDocument } from '../db.js';
import { requireAuth } from '../auth.js';
import { config } from '../config.js';
import { PROFILES, STATES, validateStep, simulateOcr, lastDoc, lastOkDoc, computeChecks } from '../domain.js';
import { addEvent, touch, serializeApplication, getApplicationForUser, getDocuments } from '../service.js';

const router = Router();
router.use(requireAuth);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${extname(file.originalname || '')}`),
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes },
  fileFilter: (_req, file, cb) => {
    if (config.allowedMime.includes(file.mimetype)) return cb(null, true);
    cb(new Error('unsupported_type'));
  },
});

const APP_COLS = [
  'step', 'profile', 'nome', 'cpf', 'nasc', 'email', 'cep', 'rua', 'num',
  'fiscal', 'origem', 'ack', 'quiz', 'cf_id', 'cf_addr', 'state', 'resend', 't0', 't_end', 'wait_ms',
];

// GET /api/onboarding/profiles — perfis de teste (dados fictícios).
router.get('/profiles', (_req, res) => {
  const profiles = Object.entries(PROFILES).map(([code, p]) => ({ code, data: p.d }));
  res.json({ profiles });
});

// POST /api/onboarding/reset — apaga as aplicações do usuário (recomeçar demonstração).
router.post('/reset', (req, res) => {
  db.prepare('DELETE FROM applications WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

// GET /api/onboarding — aplicações do usuário logado.
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, profile, state, step, updated_at FROM applications WHERE user_id = ? ORDER BY updated_at DESC').all(req.user.id);
  res.json({ applications: rows });
});

// POST /api/onboarding — cria uma aplicação (opcionalmente com perfil de teste).
router.post('/', (req, res) => {
  const profile = req.body.profile && PROFILES[req.body.profile] ? req.body.profile : null;
  const seed = profile ? PROFILES[profile].d : {};
  const t0 = nowIso();
  const info = db.prepare(`
    INSERT INTO applications (user_id, profile, state, step, nome, cpf, nasc, email, cep, rua, num, t0, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    req.user.id, profile, 'rascunho', profile ? 1 : 0,
    seed.nome || '', seed.cpf || '', seed.nasc || '', seed.email || '',
    seed.cep || '', seed.rua || '', seed.num || '', t0, t0, t0,
  );
  const id = Number(info.lastInsertRowid);
  addEvent(id, 'Sistema', 'system.profile_loaded', { profile: profile || 'blank' });
  res.status(201).json({ application: serializeApplication(id) });
});

// GET /api/onboarding/:id — detalhe (somente o dono).
router.get('/:id', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });
  res.json({ application: serializeApplication(app.id) });
});

// PATCH /api/onboarding/:id — atualiza campos, etapa, confirmações ou estado de rascunho.
router.patch('/:id', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });

  const sets = [];
  const params = [];

  if (typeof req.body.step === 'number') {
    sets.push('step = ?');
    params.push(Math.max(0, Math.min(7, Math.floor(req.body.step))));
  }
  if (req.body.profile && PROFILES[req.body.profile]) {
    const seed = PROFILES[req.body.profile].d;
    sets.push('profile = ?', 'nome = ?', 'cpf = ?', 'nasc = ?', 'email = ?', 'cep = ?', 'rua = ?', 'num = ?');
    params.push(req.body.profile, seed.nome, seed.cpf, seed.nasc, seed.email, seed.cep, seed.rua, seed.num);
  }
  const data = req.body.data || {};
  const fieldMap = {
    nome: 'nome', cpf: 'cpf', nasc: 'nasc', email: 'email',
    cep: 'cep', rua: 'rua', num: 'num', fiscal: 'fiscal', origem: 'origem', quiz: 'quiz',
  };
  for (const [k, col] of Object.entries(fieldMap)) {
    if (typeof data[k] === 'string') {
      sets.push(`${col} = ?`);
      params.push(data[k]);
    }
  }
  if (typeof data.ack === 'boolean') {
    sets.push('ack = ?');
    params.push(data.ack ? 1 : 0);
  }
  const cf = req.body.confirmations || {};
  if (typeof cf.id === 'boolean') {
    sets.push('cf_id = ?');
    params.push(cf.id ? 1 : 0);
  }
  if (typeof cf.addr === 'boolean') {
    sets.push('cf_addr = ?');
    params.push(cf.addr ? 1 : 0);
  }

  if (!sets.length) return res.json({ application: serializeApplication(app.id) });

  sets.push('updated_at = ?');
  params.push(nowIso());
  params.push(app.id);
  db.prepare(`UPDATE applications SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  res.json({ application: serializeApplication(app.id) });
});

// POST /api/onboarding/:id/submit — valida e envia para análise.
router.post('/:id/submit', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });

  const data = {
    nome: app.nome, cpf: app.cpf, nasc: app.nasc, email: app.email,
    cep: app.cep, rua: app.rua, num: app.num, fiscal: app.fiscal, origem: app.origem,
  };
  const errors = {};
  for (const step of [1, 2]) Object.assign(errors, validateStep(step, data));

  const docs = getDocuments(app.id);
  if (!lastDoc(docs, 'id')) errors.docs = 'missing_identity';
  if (!lastDoc(docs, 'addr')) errors.docs = errors.docs ? 'missing_both' : 'missing_address';
  if (!app.cf_id || !app.cf_addr) errors.confirmation = 'confirm_readings';
  if (!data.fiscal) errors.fiscal = 'required';
  if (!data.origem) errors.origem = 'required';
  if (!app.ack) errors.ack = 'required';
  if (app.quiz !== 'b') errors.quiz = app.quiz ? 'wrong_answer' : 'required';

  if (Object.keys(errors).length) {
    return res.status(400).json({ error: 'validation', errors });
  }

  db.prepare(`UPDATE applications SET state = ?, step = 7, t_end = ?, wait_ms = wait_ms + 1200, updated_at = ? WHERE id = ?`)
    .run('em análise', nowIso(), nowIso(), app.id);
  addEvent(app.id, 'Investidor', 'investor.submitted');
  addEvent(app.id, 'Sistema', 'system.under_review');
  res.json({ application: serializeApplication(app.id) });
});

// POST /api/onboarding/:id/documents — upload de documento (multipart).
router.post('/:id/documents', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });

  upload.single('file')(req, res, (err) => {
    if (err) {
      const code = err.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : err.message === 'unsupported_type' ? 'unsupported_type' : 'upload_failed';
      return res.status(400).json({ error: code });
    }
    const kind = req.body.kind === 'id' ? 'id' : 'addr';
    if (!req.file) return res.status(400).json({ error: 'missing_file' });

    const existing = db.prepare('SELECT COUNT(*) AS c FROM documents WHERE application_id = ? AND kind = ?').get(app.id, kind);
    const version = Number(existing.c) + 1;

    const classification = simulateOcr(kind, app.profile, version, {
      nome: app.nome, cpf: app.cpf, rua: app.rua, num: app.num, cep: app.cep,
    });

    const info = db.prepare(`
      INSERT INTO documents (application_id, kind, file_name, mime, size, version, stored_path, classification, status, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(
      app.id, kind, req.file.originalname, req.file.mimetype, req.file.size, version,
      req.file.filename, JSON.stringify(classification), classification.fail ? 'fail' : 'ok', nowIso(),
    );

    const docId = Number(info.lastInsertRowid);
    addEvent(app.id, 'Investidor', 'investor.sent_doc', { kind, version, file: req.file.originalname });
    if (classification.fail) {
      addEvent(app.id, 'Sistema', 'system.doc_read_failed', { kind, version });
    } else {
      addEvent(app.id, 'Sistema', 'system.doc_read', { kind, version });
    }
    db.prepare('UPDATE applications SET wait_ms = wait_ms + 900, updated_at = ? WHERE id = ?').run(nowIso(), app.id);
    touch(app.id);

    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
    res.status(201).json({ document: rowToDocument(doc) });
  });
});

// POST /api/onboarding/:id/resend — investidor inicia reenvio do comprovante.
router.post('/:id/resend', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });
  db.prepare('UPDATE applications SET resend = 1, step = 3, updated_at = ? WHERE id = ?').run(nowIso(), app.id);
  res.json({ application: serializeApplication(app.id) });
});

// POST /api/onboarding/:id/complete-docs — fecha a etapa de documentos.
router.post('/:id/complete-docs', (req, res) => {
  const app = getApplicationForUser(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ error: 'not_found' });
  if (app.resend) {
    const docs = getDocuments(app.id);
    const ad = lastOkDoc(docs, 'addr');
    if (!ad) return res.status(400).json({ error: 'missing_valid_address' });
    db.prepare('UPDATE applications SET resend = 0, state = ?, step = 7, t_end = ?, updated_at = ? WHERE id = ?')
      .run('em análise', nowIso(), nowIso(), app.id);
    addEvent(app.id, 'Sistema', 'system.resend_received');
  }
  res.json({ application: serializeApplication(app.id) });
});

export default router;
