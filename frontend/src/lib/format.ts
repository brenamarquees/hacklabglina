// Helpers de máscara, formatação e validação local (espelha o backend).

export function maskCPF(v: string): string {
  return v
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function maskCEP(v: string): string {
  return v
    .replace(/\D/g, '')
    .slice(0, 8)
    .replace(/(\d{5})(\d)/, '$1-$2');
}

const STATE_KEYS: Record<string, string> = {
  rascunho: 'rascunho',
  enviado: 'enviado',
  'em análise': 'em_analise',
  pendência: 'pendencia',
  concluído: 'concluido',
};

export function stateKey(state: string): string {
  return STATE_KEYS[state] || state;
}

export function formatDate(iso: string, locale = 'pt-BR'): string {
  if (!iso) return '—';
  // Datas puras (AAAA-MM-DD) são tratadas como data local: new Date('1990-05-14')
  // interpreta como meia-noite UTC e, no Brasil (UTC-3), mostraria o dia anterior.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale);
}

export function formatTime(ts: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function validCPF(value: string): boolean {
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

// Retorna código de erro (mesmo do backend) ou null.
export function validateField(field: string, value: string): string | null {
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

export function activeTime(activeSeconds: number | null | undefined): { min: number; sec: number } {
  const s = Math.max(0, Math.floor(activeSeconds ?? 0));
  return { min: Math.floor(s / 60), sec: s % 60 };
}
