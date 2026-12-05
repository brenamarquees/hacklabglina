import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  // Chave de assinatura do JWT. Em produção, defina JWT_SECRET no ambiente.
  jwtSecret: process.env.JWT_SECRET || 'glina-onboarding-dev-secret-troque-em-producao',
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  maxUploadBytes: 5 * 1024 * 1024, // 5 MB
  allowedMime: ['application/pdf', 'image/jpeg', 'image/png'],
};
