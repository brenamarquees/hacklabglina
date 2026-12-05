import 'dotenv/config';
import { randomBytes } from 'node:crypto';

// Chave de assinatura do JWT. Nunca fica no código: vem da variável de ambiente
// JWT_SECRET (no Render ela é gerada automaticamente pelo render.yaml). Se não
// estiver definida, geramos uma chave aleatória a cada inicialização, assim não
// existe nenhum segredo conhecido no repositório (os logins expiram ao reiniciar).
function resolveJwtSecret() {
  const fromEnv = (process.env.JWT_SECRET || '').trim();
  if (fromEnv.length >= 32) return fromEnv;
  if (fromEnv) console.warn('[config] JWT_SECRET muito curto (mínimo 32 caracteres); usando chave aleatória temporária.');
  else console.warn('[config] JWT_SECRET não definido; usando chave aleatória temporária.');
  return randomBytes(48).toString('hex');
}

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: resolveJwtSecret(),
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  maxUploadBytes: 5 * 1024 * 1024, // 5 MB
  allowedMime: ['application/pdf', 'image/jpeg', 'image/png'],
};
