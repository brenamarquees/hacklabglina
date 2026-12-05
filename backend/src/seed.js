import { pathToFileURL } from 'node:url';
import { db, nowIso } from './db.js';
import { hashPassword } from './auth.js';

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

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const n = ensureSeed();
  console.log(`Seed concluído: ${n} usuário(s) criado(s).`);
  console.log('Credenciais de demonstração:');
  for (const u of DEMO_USERS) console.log(`  ${u.email} / ${u.password}  (${u.role})`);
}
