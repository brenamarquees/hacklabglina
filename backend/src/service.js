import { db, nowIso, rowToApplication, rowToDocument, rowToEvent } from './db.js';
import { computeChecks } from './domain.js';

export function getApplicationRow(id) {
  return db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
}

export function getApplicationForUser(id, userId) {
  return db.prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?').get(id, userId);
}

export function getDocuments(appId) {
  return db.prepare('SELECT * FROM documents WHERE application_id = ? ORDER BY id').all(appId).map(rowToDocument);
}

export function addEvent(appId, who, key, params = {}) {
  db.prepare('INSERT INTO events (application_id, who, key, params, created_at) VALUES (?,?,?,?,?)')
    .run(appId, who, key, JSON.stringify(params), nowIso());
}

export function touch(appId) {
  db.prepare('UPDATE applications SET updated_at = ? WHERE id = ?').run(nowIso(), appId);
}

// Monta a resposta completa de uma aplicação (dados + docs + eventos + pareceres).
export function serializeApplication(id) {
  const app = getApplicationRow(id);
  if (!app) return null;
  const docs = getDocuments(id);
  const events = db.prepare('SELECT * FROM events WHERE application_id = ? ORDER BY id DESC').all(id).map(rowToEvent);
  const base = rowToApplication(app);
  const checks = computeChecks(base.data, docs, base.data);

  let activeSeconds = null;
  if (base.t0 && base.tEnd) {
    const active = (new Date(base.tEnd).getTime() - new Date(base.t0).getTime() - base.waitMs) / 1000;
    activeSeconds = Math.max(0, Math.round(active));
  }

  return {
    ...base,
    documents: docs,
    events,
    checks,
    timing: { waitMs: base.waitMs, t0: base.t0, tEnd: base.tEnd, activeSeconds },
  };
}
