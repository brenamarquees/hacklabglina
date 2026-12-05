// Lógica de negócio do desafio "Onboarding em 5 minutos".
// Esta camada é a fonte de verdade das validações, do OCR simulado e dos
// pareceres automático × humano. Não contém texto de apresentação (i18n fica no front).

export const STATES = ['rascunho', 'enviado', 'em análise', 'pendência', 'concluído'];

// Perfis de teste com dados FICTÍCIOS (mesmos do protótipo original).
export const PROFILES = {
  'TESTE-001': {
    d: { nome: 'Marina Teste Souza', cpf: '529.982.247-25', nasc: '1990-05-14', email: 'marina@exemplo.teste', cep: '01310-100', rua: 'Av. Paulista', num: '1000' },
  },
  'TESTE-002': {
    d: { nome: 'Rafael Teste Lima', cpf: '111.444.777-35', nasc: '1985-11-02', email: 'rafael@exemplo.teste', cep: '30130-010', rua: 'Av. Afonso Pena', num: '200' },
  },
  'TESTE-003': {
    d: { nome: 'Ana Teste Prado', cpf: '935.411.347-80', nasc: '1993-03-21', email: 'ana@exemplo.teste', cep: '80010-000', rua: 'Rua XV de Novembro', num: '80' },
  },
};

export function validCPF(value) {
  const v = String(value || '').replace(/\D/g, '');
  if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false;
  for (const n of [9, 10]) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(v[i]) * (n + 1 - i);
    const r = ((s * 10) % 11) % 10;
    if (r !== Number(v[n])) return false;
  }
  return true;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CEP_RE = /^\d{5}-\d{3}$/;

// Validação de campos por etapa (1 = dados pessoais, 2 = endereço).
export const STEP_FIELDS = { 1: ['nome', 'cpf', 'nasc', 'email'], 2: ['cep', 'rua', 'num'] };

export function validateField(field, value) {
  const v = String(value ?? '');
  switch (field) {
    case 'nome':
      return v.trim().split(/\s+/).length < 2 ? 'nome' : null;
    case 'cpf':
      return validCPF(v) ? null : 'cpf';
    case 'nasc': {
      if (!v) return 'nasc';
      const age = (Date.now() - new Date(v).getTime()) / 31557600000;
      if (age < 18) return 'nasc_underage';
      if (age > 110) return 'nasc_invalid';
      return null;
    }
    case 'email':
      return EMAIL_RE.test(v) ? null : 'email';
    case 'cep':
      return CEP_RE.test(v) ? null : 'cep';
    case 'rua':
      return v.trim().length < 3 ? 'rua' : null;
    case 'num':
      return v.trim() ? null : 'num';
    default:
      return null;
  }
}

// Retorna { [campo]: códigoDeErro } para uma etapa; vazio se válida.
export function validateStep(step, data) {
  const errors = {};
  (STEP_FIELDS[step] || []).forEach((field) => {
    const err = validateField(field, data[field]);
    if (err) errors[field] = err;
  });
  return errors;
}

export const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

// Simulação de leitura (OCR) de documento. Determinística, igual ao protótipo.
// kind: 'id' | 'addr'. profile: código do perfil. version: versão do documento.
export function simulateOcr(kind, profile, version, data) {
  if (kind === 'id') {
    return {
      kind: 'id',
      nome: (data.nome || '').toUpperCase(),
      cpf: data.cpf || '',
      conf: 0.97,
      validade: '2032-04-10',
    };
  }
  if (profile === 'TESTE-002' && version === 1) {
    return { kind: 'addr', fail: true, failCode: 'unreadable_address' };
  }
  return {
    kind: 'addr',
    end: profile === 'TESTE-003' ? 'Rua Augusta, 500 · 01305-000' : `${data.rua}, ${data.num} · ${data.cep}`,
    conf: profile === 'TESTE-003' ? 0.91 : 0.94,
    validade: '2027-01-13',
  };
}

export function lastOkDoc(docs, kind) {
  return [...docs].reverse().find((d) => d.kind === kind && d.classification && !d.classification.fail);
}

export function lastDoc(docs, kind) {
  return [...docs].reverse().find((d) => d.kind === kind);
}

// Pareceres automático × humano. Retorna array com chave estável (para i18n),
// se é automático e, quando automático, o resultado booleano + evidência.
export function computeChecks(data, docs, dc) {
  const id = lastOkDoc(docs, 'id');
  const ad = lastOkDoc(docs, 'addr');
  const pc = (x) => `${Math.round(x * 100)}%`;
  const checks = [];

  checks.push({
    key: 'cpf_format',
    automatic: true,
    ok: validCPF(data.cpf),
    evidence: { available: true },
  });
  checks.push({
    key: 'email_format',
    automatic: true,
    ok: EMAIL_RE.test(data.email),
    evidence: { available: true },
  });
  checks.push({
    key: 'name_match',
    automatic: true,
    ok: !!id && norm(id.classification.nome) === norm(data.nome),
    evidence: id
      ? { available: true, nome: data.nome, docNome: id.classification.nome, conf: pc(id.classification.conf) }
      : { available: false },
  });
  checks.push({
    key: 'cpf_match',
    automatic: true,
    ok: !!id && id.classification.cpf === data.cpf,
    evidence: id
      ? { available: true, cpf: data.cpf, docCpf: id.classification.cpf }
      : { available: false },
  });
  checks.push({
    key: 'address_match',
    automatic: true,
    ok: !!ad && norm(ad.classification.end) === norm(`${data.rua}, ${data.num} · ${data.cep}`),
    evidence: ad
      ? {
          available: true,
          ficha: `${data.rua}, ${data.num} · ${data.cep}`,
          comprovante: ad.classification.end,
          conf: pc(ad.classification.conf),
        }
      : { available: false },
  });
  checks.push({
    key: 'identity_owner',
    automatic: false,
    evidence: { available: true },
  });
  checks.push({
    key: 'authenticity',
    automatic: false,
    evidence: { available: true },
  });
  checks.push({
    key: 'funds_origin',
    automatic: false,
    evidence: { available: true, origem: dc.origem || '' },
  });

  return checks;
}

// "Perguntar ao cofre": análise simples de pergunta → resposta estruturada.
export function askVault(question, docs, dc) {
  const q = norm(question);
  const id = lastOkDoc(docs, 'id');
  const ad = lastOkDoc(docs, 'addr');

  const addrRe = /endere|mora|cep|rua|address|direcci|calle|street/;
  const cpfRe = /cpf/;
  const nameRe = /nome|chama|name|nombre|llama/;
  const missingRe = /falta|pend|venc|valid|missing|pendiente|expir/;

  if (addrRe.test(q)) {
    return ad
      ? { kind: 'address', value: ad.classification.end, source: { kind: 'addr', version: ad.version }, confidence: ad.classification.conf }
      : { kind: 'no_address' };
  }
  if (cpfRe.test(q)) {
    return id
      ? { kind: 'cpf', value: id.classification.cpf, source: { kind: 'id', version: id.version }, confidence: id.classification.conf }
      : { kind: 'no_id' };
  }
  if (nameRe.test(q)) {
    return id
      ? { kind: 'name', value: id.classification.nome, source: { kind: 'id', version: id.version }, confidence: id.classification.conf }
      : { kind: 'no_id' };
  }
  if (missingRe.test(q)) {
    const missing = [
      !id && 'id',
      !ad && 'addr',
      !dc.origem && 'origem',
    ].filter(Boolean);
    return { kind: 'missing', missing, validity: ad ? ad.classification.validade : null };
  }
  return { kind: 'notfound' };
}
