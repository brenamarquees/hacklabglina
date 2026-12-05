export interface ApplicationData {
  nome: string;
  cpf: string;
  nasc: string;
  email: string;
  cep: string;
  rua: string;
  num: string;
  fiscal: string;
  origem: string;
  ack: boolean;
  quiz: string;
}

export interface DocClassification {
  kind?: 'id' | 'addr';
  nome?: string;
  cpf?: string;
  end?: string;
  conf?: number;
  validade?: string;
  fail?: boolean;
  failCode?: string;
}

export interface AppDocument {
  id: number;
  applicationId: number;
  kind: 'id' | 'addr';
  fileName: string;
  mime: string;
  size: number;
  version: number;
  status: string;
  classification: DocClassification;
  createdAt: string;
}

export interface Check {
  key: string;
  automatic: boolean;
  ok: boolean | null;
  evidence: Record<string, unknown>;
}

export interface AppEvent {
  id: number;
  who: string;
  key: string;
  params: Record<string, string>;
  createdAt: string;
}

export interface Application {
  id: number;
  userId: number;
  profile: string | null;
  state: string;
  step: number;
  data: ApplicationData;
  confirmations: { id: boolean; addr: boolean };
  resend?: boolean;
  documents: AppDocument[];
  events: AppEvent[];
  checks: Check[];
  waitMs: number;
  t0: string | null;
  tEnd: string | null;
  timing: { waitMs: number; t0: string | null; tEnd: string | null; activeSeconds: number | null };
  createdAt: string;
  updatedAt: string;
}

export interface CaseSummary {
  id: number;
  profile: string | null;
  state: string;
  step: number;
  nome: string;
  updated_at: string;
  owner_name: string;
  owner_email: string;
}

export interface Profile {
  code: string;
}

export interface AskAnswer {
  kind: string;
  value?: string;
  source?: { kind: string; version: number };
  confidence?: number;
  missing?: string[];
  validity?: string | null;
}
