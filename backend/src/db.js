import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = join(__dirname, '..', 'data');
export const UPLOADS_DIR = join(__dirname, '..', 'uploads');
export const DB_PATH = join(DATA_DIR, 'glina.db');

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('investidor','analista')),
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile TEXT,
  state TEXT NOT NULL DEFAULT 'rascunho',
  step INTEGER NOT NULL DEFAULT 0,
  nome TEXT NOT NULL DEFAULT '',
  cpf TEXT NOT NULL DEFAULT '',
  nasc TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  cep TEXT NOT NULL DEFAULT '',
  rua TEXT NOT NULL DEFAULT '',
  num TEXT NOT NULL DEFAULT '',
  fiscal TEXT NOT NULL DEFAULT '',
  origem TEXT NOT NULL DEFAULT '',
  ack INTEGER NOT NULL DEFAULT 0,
  quiz TEXT NOT NULL DEFAULT '',
  cf_id INTEGER NOT NULL DEFAULT 0,
  cf_addr INTEGER NOT NULL DEFAULT 0,
  resend INTEGER NOT NULL DEFAULT 0,
  wait_ms INTEGER NOT NULL DEFAULT 0,
  t0 TEXT,
  t_end TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('id','addr')),
  file_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  version INTEGER NOT NULL,
  stored_path TEXT,
  classification TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'ok',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  who TEXT NOT NULL,
  key TEXT NOT NULL,
  params TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_apps_user ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_docs_app ON documents(application_id);
CREATE INDEX IF NOT EXISTS idx_events_app ON events(application_id);
`);

export function nowIso() {
  return new Date().toISOString();
}

// ---- Helpers de linha <-> objeto ----

export function rowToApplication(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    profile: row.profile,
    state: row.state,
    step: row.step,
    data: {
      nome: row.nome,
      cpf: row.cpf,
      nasc: row.nasc,
      email: row.email,
      cep: row.cep,
      rua: row.rua,
      num: row.num,
      fiscal: row.fiscal,
      origem: row.origem,
      ack: !!row.ack,
      quiz: row.quiz,
    },
    confirmations: { id: !!row.cf_id, addr: !!row.cf_addr },
    resend: !!row.resend,
    waitMs: row.wait_ms,
    t0: row.t0,
    tEnd: row.t_end,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToDocument(row) {
  if (!row) return null;
  let classification = {};
  try {
    classification = JSON.parse(row.classification || '{}');
  } catch {
    classification = {};
  }
  return {
    id: row.id,
    applicationId: row.application_id,
    kind: row.kind,
    fileName: row.file_name,
    mime: row.mime,
    size: row.size,
    version: row.version,
    status: row.status,
    classification,
    createdAt: row.created_at,
  };
}

export function rowToEvent(row) {
  if (!row) return null;
  let params = {};
  try {
    params = JSON.parse(row.params || '{}');
  } catch {
    params = {};
  }
  return { id: row.id, who: row.who, key: row.key, params, createdAt: row.created_at };
}
