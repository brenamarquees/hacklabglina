import { pathToFileURL } from 'node:url';
import { db, nowIso } from './db.js';
import { hashPassword } from './auth.js';
import { PROFILES, simulateOcr } from './domain.js';
import { addEvent } from './service.js';

// Usuários de demonstração. Senha padronizada apenas para teste local.
const DEMO_USERS = [
  { email: 'analista@glina.demo', password: 'glina123', name: 'Ana Glina', role: 'analista' },
  { email: 'marina@exemplo.teste', password: 'glina123', name: 'Marina Teste Souza', role: 'investidor' },
  { email: 'rafael@exemplo.teste', password: 'glina123', name: 'Rafael Teste Lima', role: 'investidor' },
  { email: 'ana@exemplo.teste', password: 'glina123', name: 'Ana Teste Prado', role: 'investidor' },
];

export function ensureSeed() {
  const insert = db.prepare('INSERT INTO users (email, password_hash, role, name, created_at) VALUES (?,?,?,?,?)');
  let created = 0;
  for (const u of DEMO_USERS) {
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(u.email);
    if (!exists) {
      insert.run(u.email, hashPassword(u.password), u.role, u.name, nowIso());
      created += 1;
    }
  }
  return created;
}

// Casos de demonstração já enviados, para a fila do analista nunca começar vazia
// (o disco do plano gratuito é apagado quando o servidor reinicia).
const DEMO_CASES = [
  { email: 'marina@exemplo.teste', profile: 'TESTE-001' },
  { email: 'rafael@exemplo.teste', profile: 'TESTE-002' },
  { email: 'ana@exemplo.teste', profile: 'TESTE-003' },
];

export function ensureDemoCases() {
  let created = 0;
  for (const c of DEMO_CASES) {
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(c.email);
    if (!user) continue;
    const has = db.prepare('SELECT id FROM applications WHERE user_id = ?').get(user.id);
    if (has) continue;
    const d = PROFILES[c.profile].d;
    const t = nowIso();
    const info = db.prepare(`INSERT INTO applications (user_id, profile, state, step, nome, cpf, nasc, email, cep, rua, num,
      fiscal, origem, ack, quiz, cf_id, cf_addr, t0, t_end, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      user.id, c.profile, 'em análise', 7, d.nome, d.cpf, d.nasc, d.email, d.cep, d.rua, d.num,
      'Só no Brasil', 'Salário ou renda do trabalho', 1, 'b', 1, 1, t, t, t, t);
    const appId = Number(info.lastInsertRowid);
    const docs = [['id', 'FICTICIO-identidade.png', 'image/png', 1]];
    if (c.profile === 'TESTE-002') docs.push(['addr', 'FICTICIO-comprovante.pdf', 'application/pdf', 1], ['addr', 'FICTICIO-comprovante.pdf', 'application/pdf', 2]);
    else docs.push(['addr', 'FICTICIO-comprovante.pdf', 'application/pdf', 1]);
    for (const [kind, file, mime, version] of docs) {
      const cl = simulateOcr(kind, c.profile, version, d);
      db.prepare(`INSERT INTO documents (application_id, kind, file_name, mime, size, version, stored_path, classification, status, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(appId, kind, file, mime, 8, version, null, JSON.stringify(cl), cl.fail ? 'fail' : 'ok', t);
      addEvent(appId, 'Investidor', 'investor.sent_doc', { kind, version, file });
      if (cl.fail) addEvent(appId, 'Sistema', 'system.doc_read_failed', { kind, version });
    }
    addEvent(appId, 'Investidor', 'investor.submitted');
    addEvent(appId, 'Sistema', 'system.under_review');
    created += 1;
  }
  return created;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const n = ensureSeed();
  console.log(`Seed concluído: ${n} usuário(s) criado(s).`);
  console.log('Credenciais de demonstração:');
  for (const u of DEMO_USERS) console.log(`  ${u.email} / ${u.password}  (${u.role})`);
}
