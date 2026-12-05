import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { api, ApiError } from '../../lib/api';
import { activeTime, formatDate, maskCEP, maskCPF, validateField } from '../../lib/format';
import type { AppDocument, Application, ApplicationData, Profile } from '../../types';
import { Lina } from '../../components/Lina';
import { Chip } from '../../components/Chip';
import { ChecksTable, StateTimeline, EventLog } from '../../components/common';
import linaImages from '../../assets/lina.json';

const LINA_FACE = (linaImages as Record<string, string>).rosto;

const norm = (s: string) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

function StepsNav({ step, eta }: { step: number; eta: number }) {
  const { t } = useTranslation();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('flow-aside')), []);
  if (!slot) return null;
  return createPortal(
    <>
      <p className="steps-eta">
        <b>{t('stepsNav.eta', { min: eta })}</b>
        {t('stepsNav.left')}
      </p>
      <ol className="steps-nav">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <li key={n} data-state={n < step ? 'done' : n === step ? 'current' : 'next'} aria-current={n === step ? 'step' : undefined}>
            <span>{t(`steps.${n}`)}</span>
          </li>
        ))}
      </ol>
    </>,
    slot,
  );
}

function Progress({ step }: { step: number }) {
  const { t } = useTranslation();
  const eta = [5, 4, 3, 3, 2, 1, 1, 0][step] ?? 0;
  return (
    <>
      <StepsNav step={step} eta={eta} />
      <div className="bar" role="progressbar" aria-valuemin={1} aria-valuemax={7} aria-valuenow={step}>
        <i style={{ width: `${(step / 7) * 100}%` }} />
      </div>
      <div className="meta">
        <span>{t('invest.stepOf', { current: step, name: t(`steps.${step}`) })}</span>
        <span>{t('invest.eta', { min: eta })}</span>
      </div>
    </>
  );
}

function Field({
  id,
  label,
  why,
  value,
  error,
  onChange,
  type = 'text',
  inputMode,
  maxLength,
}: {
  id: string;
  label: string;
  why: string;
  value: string;
  error: string | null;
  onChange: (v: string) => void;
  type?: string;
  inputMode?: string;
  maxLength?: number;
}) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <p className="why" id={`${id}-w`}>
        {why}
      </p>
      <input
        type={type}
        id={id}
        value={value}
        inputMode={inputMode as 'text' | 'numeric'}
        maxLength={maxLength}
        aria-describedby={`${id}-w ${id}-e`}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="err" id={`${id}-e`} role="alert">
        {error}
      </p>
    </div>
  );
}

// Uma fala da Lina na conversa: pergunta, motivo e os campos dentro do próprio balão.
function Turn({ title, say, note, children }: { title: string; say: string; note?: string; children: ReactNode }) {
  return (
    <div className="turn">
      <img className="turn__avatar" src={LINA_FACE} alt="" width={44} height={44} />
      <section className="turn__bubble" aria-labelledby="turn-title">
        <h1 tabIndex={-1} id="turn-title" className="sr-only">{title}</h1>
        <p className="turn__say">{say}</p>
        {note && <p className="turn__note">{note}</p>}
        {children}
      </section>
    </div>
  );
}

function Typing() {
  const { t } = useTranslation();
  return (
    <div className="turn" aria-live="polite">
      <img className="turn__avatar" src={LINA_FACE} alt="" width={44} height={44} />
      <div className="turn__typing" role="status" aria-label={t('chat.typing')}>
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function InvestorFlow() {
  const { t } = useTranslation();
  const [app, setApp] = useState<Application | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [step, setStep] = useState(0);
  const [replacing, setReplacing] = useState<Record<string, boolean>>({});
  const [part, setPart] = useState(0); // subparte da etapa (etapas 1 e 5 têm duas falas)
  const [typing, setTyping] = useState(false);
  const firstTurn = useRef(true);
  const [draft, setDraft] = useState<ApplicationData>(emptyData());
  const [cf, setCf] = useState({ id: false, addr: false });
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [docErrors, setDocErrors] = useState<Record<string, string | null>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  function emptyData(): ApplicationData {
    return { nome: '', cpf: '', nasc: '', email: '', cep: '', rua: '', num: '', fiscal: '', origem: '', ack: false, quiz: '' };
  }

  const refresh = useCallback(async () => {
    if (!app) return;
    const d = await api.get(`/api/onboarding/${app.id}`);
    const next: Application = d.application;
    setApp(next);
    setStep(next.step);
    setDraft(next.data);
    setCf(next.confirmations);
  }, [app]);

  useEffect(() => {
    (async () => {
      try {
        const [profRes, appsRes] = await Promise.all([api.get('/api/onboarding/profiles'), api.get('/api/onboarding')]);
        setProfiles(profRes.profiles);
        const apps = appsRes.applications as { id: number }[];
        if (apps.length) {
          const d = await api.get(`/api/onboarding/${apps[0].id}`);
          const a = d.application as Application;
          setApp(a);
          setStep(a.step);
          setDraft(a.data);
          setCf(a.confirmations);
        }
      } catch {
        // ignorado: sem aplicações ainda
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A Lina "digita" por um instante antes de cada nova pergunta (não na primeira tela
  // e não para quem pediu menos animação ao sistema).
  useLayoutEffect(() => {
    if (firstTurn.current) {
      firstTurn.current = false;
      return;
    }
    if (step < 1 || step > 6) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTyping(true);
    const id = window.setTimeout(() => setTyping(false), 550);
    return () => window.clearTimeout(id);
  }, [step, part]);

  // Leva a pessoa até a pergunta atual.
  useEffect(() => {
    if (typing || step < 1 || step > 6) return;
    const el = document.querySelector('.turn:last-of-type');
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const y = el.getBoundingClientRect().top + window.scrollY - 140;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }, [step, part, typing]);

  function updateDraft(patch: Partial<ApplicationData>) {
    setDraft((d) => ({ ...d, ...patch }));
  }

  function clearError(field: string) {
    setErrors((e) => ({ ...e, [field]: null }));
  }

  async function patch(partial: Record<string, unknown>) {
    if (!app) return;
    const d = await api.patch(`/api/onboarding/${app.id}`, partial);
    setApp(d.application);
  }

  async function goTo(n: number, p = 0) {
    setPart(p);
    setStep(n);
    if (app) await patch({ step: n });
  }

  async function createApp(profile: string) {
    setBusy(true);
    try {
      const d = await api.post('/api/onboarding', { profile });
      const a = d.application as Application;
      setApp(a);
      setDraft(a.data);
      setCf(a.confirmations);
      setStep(a.step);
    } finally {
      setBusy(false);
    }
  }

  async function restart() {
    if (!app) return;
    await api.post('/api/onboarding/reset');
    setApp(null);
    setStep(0);
    setDraft(emptyData());
    setCf({ id: false, addr: false });
    setSelectedProfile(null);
  }

  function validateStepFields(fields: string[]): boolean {
    let ok = true;
    const next: Record<string, string | null> = {};
    for (const f of fields) {
      const code = validateField(f, draft[f as keyof ApplicationData] as string);
      next[f] = code ? t(`val.${code}`) : null;
      if (code) ok = false;
    }
    setErrors(next);
    return ok;
  }

  // ---------- documentos ----------
  const lastDoc = (kind: 'id' | 'addr') => [...(app?.documents || [])].reverse().find((d) => d.kind === kind);
  const lastOk = (kind: 'id' | 'addr') => [...(app?.documents || [])].reverse().find((d) => d.kind === kind && !d.classification.fail);

  async function doUpload(kind: 'id' | 'addr', file: File) {
    if (!app || uploading) return;
    const okExt = /\.(pdf|jpe?g|png)$/i.test(file.name) && file.size <= 5 * 1024 * 1024;
    if (!okExt) {
      setDocErrors((e) => ({ ...e, [kind]: t('doc.invalidFile') }));
      return;
    }
    setDocErrors((e) => ({ ...e, [kind]: null }));
    setUploading(kind);
    const fd = new FormData();
    fd.append('kind', kind);
    fd.append('file', file);
    try {
      await api.upload(`/api/onboarding/${app.id}/documents`, fd);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      const msg = code === 'file_too_large' ? t('doc.errTooLarge') : code === 'unsupported_type' ? t('doc.errUnsupported') : t('doc.errGeneric');
      setDocErrors((x) => ({ ...x, [kind]: msg }));
      setUploading(null);
      return;
    }
    setTimeout(async () => {
      setUploading(null);
      setReplacing((r) => ({ ...r, [kind]: false }));
      await refresh();
    }, 900);
  }

  function uploadSample(kind: 'id' | 'addr') {
    const name = kind === 'id' ? 'FICTICIO-identidade.png' : 'FICTICIO-comprovante.pdf';
    const file = new File(['FICTICIO'], name, { type: kind === 'id' ? 'image/png' : 'application/pdf' });
    doUpload(kind, file);
  }

  function onFileChange(kind: 'id' | 'addr', e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) doUpload(kind, file);
  }

  async function docsContinue() {
    if (!app) return;
    const missing = [!lastDoc('id') && t('doc.missingId'), !lastDoc('addr') && t('doc.missingAddr')].filter(Boolean);
    if (missing.length) {
      setDocErrors({ docs: t('doc.missing', { list: missing.join(', ') }) });
      return;
    }
    if (app.resend) {
      await api.post(`/api/onboarding/${app.id}/complete-docs`);
      await refresh();
      return;
    }
    await goTo(4);
  }

  // ---------- step 4 ----------
  const adBad = lastDoc('addr')?.classification.fail;
  const idOk = !!lastOk('id');
  const adOk = !!lastOk('addr');
  const mismatch = adOk && lastOk('addr')!.classification.end && norm(lastOk('addr')!.classification.end!) !== norm(`${draft.rua}, ${draft.num} · ${draft.cep}`);

  async function cfContinue() {
    if (!app) return;
    const ok = cf.id && cf.addr && idOk && adOk;
    if (!ok) {
      setErrors({ cf: adBad ? t('doc.confirmResendFirst') : t('doc.confirmError') });
      return;
    }
    await patch({ confirmations: cf });
    await goTo(5);
  }

  async function useProofAddress() {
    if (!app) return;
    const end = lastOk('addr')?.classification.end || '';
    const m = end.match(/^(.+?), (.+?) · (\d{5}-\d{3})$/);
    if (m) {
      await patch({ data: { rua: m[1], num: m[2], cep: m[3] } });
      setDraft((d) => ({ ...d, rua: m[1], num: m[2], cep: m[3] }));
    }
  }

  // ---------- step 5 ----------
  async function dcContinue() {
    if (!app) return;
    const next: Record<string, string | null> = {
      fiscal: draft.fiscal ? null : t('decl.errFiscal'),
      origem: draft.origem ? null : t('decl.errOrigem'),
      ack: draft.ack ? null : t('decl.errAck'),
      quiz: !draft.quiz ? t('decl.errQuiz') : draft.quiz !== 'b' ? t('decl.errQuizWrong') : null,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    await patch({ data: { fiscal: draft.fiscal, origem: draft.origem, ack: draft.ack, quiz: draft.quiz } });
    await goTo(6);
  }

  // ---------- step 6 ----------
  async function submit() {
    if (!app) return;
    setBusy(true);
    try {
      await api.post(`/api/onboarding/${app.id}/submit`);
      await refresh();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'validation') {
        const serverErrors = (e.details as { errors?: Record<string, string> })?.errors || {};
        const mapped: Record<string, string | null> = {};
        Object.keys(serverErrors).forEach((k) => (mapped[k] = t(`val.${serverErrors[k]}`) || serverErrors[k]));
        setErrors(mapped);
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!app) return;
    await api.post(`/api/onboarding/${app.id}/resend`);
    await refresh();
  }

  if (loading) {
    return <p className="muted">{t('steps.0')}…</p>;
  }

  // Conversa: cada resposta dada vira um balão da pessoa, com "Alterar".
  const quizLabel = draft.quiz ? t(`decl.quiz${draft.quiz.toUpperCase()}`) : '';
  type Past = { key: string; q: string; a: string; at: [number, number] | null; order: number };
  const docSummary = [
    lastDoc('id') ? `${t('docType.id')} v${lastDoc('id')!.version} ${lastDoc('id')!.classification.fail ? '✕' : '✓'}` : '',
    lastDoc('addr') ? `${t('docType.addr')} v${lastDoc('addr')!.version} ${lastDoc('addr')!.classification.fail ? '✕' : '✓'}` : '',
  ].filter(Boolean).join(' · ');
  const allPast: Past[] = [
    { key: '0', q: t('chat.q0'), a: app?.profile ? `${app.profile} · ${t(`profile.${app.profile}.title`)}` : '', at: null, order: 0 },
    { key: '1a', q: t('chat.q1a'), a: [draft.nome, draft.cpf].filter(Boolean).join(' · '), at: [1, 0], order: 10 },
    { key: '1b', q: t('chat.q1b'), a: [formatDate(draft.nasc), draft.email].filter((x) => x && x !== '—').join(' · '), at: [1, 1], order: 11 },
    { key: '2', q: t('chat.q2'), a: draft.rua ? `${draft.rua}, ${draft.num} · ${draft.cep}` : '', at: [2, 0], order: 20 },
    { key: '3', q: t('chat.q3'), a: docSummary, at: [3, 0], order: 30 },
    { key: '4', q: t('chat.q4'), a: t('chat.a4'), at: [4, 0], order: 40 },
    { key: '5a', q: t('chat.q5a'), a: [draft.fiscal, draft.origem].filter(Boolean).join(' · '), at: [5, 0], order: 50 },
    { key: '5b', q: t('chat.q5b'), a: quizLabel ? `${t('chat.a5b')} · ${quizLabel}` : t('chat.a5b'), at: [5, 1], order: 51 },
  ];
  const nowOrder = step * 10 + part;
  const past = allPast.filter((x) => x.order < nowOrder);
  const history =
    app && step >= 1 && step <= 6 ? (
      <ol className="thread" aria-label={t('chat.history')}>
        {past.map((x) => (
          <li key={x.key}>
            <div className="thread__lina">
              <img src={LINA_FACE} alt="" width={28} height={28} />
              <p>{x.q}</p>
            </div>
            <div className="msg-user">
              <span>{x.a || '—'}</span>
              {x.at && (
                <button type="button" className="msg-edit" onClick={() => goTo(x.at![0], x.at![1])} aria-label={`${t('common.change')}: ${x.q}`}>
                  {t('common.change')}
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    ) : null;

  // Sem aplicação (ou reiniciada): etapa 0 — a Lina se apresenta e oferece os perfis como respostas rápidas.
  if (!app) {
    return (
      <div className="chat">
        <Turn title={t('invest.title0')} say={t('chat.hello')} note={t('invest.subtitle0')}>
          <p className="turn__ask">{t('chat.q0')}</p>
          <div className="quick">
            {profiles.map((p) => (
              <button key={p.code} type="button" disabled={busy} onClick={() => createApp(p.code)}>
                <b>{p.code} · {t(`profile.${p.code}.title`)}</b>
                <span>{t(`profile.${p.code}.desc`)}</span>
              </button>
            ))}
          </div>
        </Turn>
      </div>
    );
  }

  // ---------- etapa 1: dados pessoais ----------
  if (step === 1) {
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title1')} say={t(part === 0 ? 'chat.q1a' : 'chat.q1b')} note={t('invest.lina.explicando')}>
        {part === 0 ? (
          <>
            <Field id="nome" label={t('field.nome')} why={t('field.nomeWhy')} value={draft.nome} error={errors.nome || null} onChange={(v) => { updateDraft({ nome: v }); clearError('nome'); }} />
            <Field id="cpf" label={t('field.cpf')} why={t('field.cpfWhy')} value={draft.cpf} error={errors.cpf || null} inputMode="numeric" maxLength={14} onChange={(v) => { updateDraft({ cpf: maskCPF(v) }); clearError('cpf'); }} />
            <div className="row">
              <button className="btn" onClick={async () => { if (validateStepFields(['nome', 'cpf'])) { await patch({ data: { nome: draft.nome, cpf: draft.cpf } }); setPart(1); } }}>{t('common.continue')}</button>
            </div>
          </>
        ) : (
          <>
            <Field id="nasc" label={t('field.nasc')} why={t('field.nascWhy')} value={draft.nasc} error={errors.nasc || null} type="date" onChange={(v) => { updateDraft({ nasc: v }); clearError('nasc'); }} />
            <Field id="email" label={t('field.email')} why={t('field.emailWhy')} value={draft.email} error={errors.email || null} onChange={(v) => { updateDraft({ email: v }); clearError('email'); }} />
            <div className="row">
              <button className="ghost" onClick={() => setPart(0)}>{t('common.back')}</button>
              <button className="btn" onClick={async () => { if (validateStepFields(['nasc', 'email'])) { await patch({ data: { nasc: draft.nasc, email: draft.email } }); await goTo(2); } }}>{t('common.continue')}</button>
            </div>
          </>
        )}
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 2: endereço ----------
  if (step === 2) {
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title2')} say={t('chat.q2')} note={t('invest.lina.endereco')}>
        <Field id="cep" label={t('field.cep')} why={t('field.cepWhy')} value={draft.cep} error={errors.cep || null} inputMode="numeric" maxLength={9} onChange={(v) => { updateDraft({ cep: maskCEP(v) }); clearError('cep'); }} />
        <Field id="rua" label={t('field.rua')} why={t('field.ruaWhy')} value={draft.rua} error={errors.rua || null} onChange={(v) => { updateDraft({ rua: v }); clearError('rua'); }} />
        <Field id="num" label={t('field.num')} why={t('field.numWhy')} value={draft.num} error={errors.num || null} onChange={(v) => { updateDraft({ num: v }); clearError('num'); }} />
        <div className="row">
          <button className="ghost" onClick={() => goTo(1, 1)}>{t('common.back')}</button>
          <button className="btn" onClick={async () => { if (validateStepFields(['cep', 'rua', 'num'])) { await patch({ data: { cep: draft.cep, rua: draft.rua, num: draft.num } }); await goTo(3); } }}>{t('common.continue')}</button>
        </div>
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 3: documentos ----------
  if (step === 3) {
    const resendMode = (['id', 'addr'] as const).some((k) => lastDoc(k)?.classification.fail);
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title3')} say={resendMode ? t('chat.q3resend') : t('chat.q3')} note={resendMode ? undefined : t('invest.lina.prancheta')}>
        {(['id', 'addr'] as const).map((kind) => {
          const d = lastDoc(kind);
          if (d && !d.classification.fail && !replacing[kind] && uploading !== kind) {
            return (
              <div className="card card--done" key={kind}>
                <h3>{t(kind === 'id' ? 'doc.idTitle' : 'doc.addrTitle')}</h3>
                <p>
                  {t('doc.sent', { file: d.fileName, v: d.version })}{' '}
                  <Chip kind="ok" icon="✓">{t('doc.readOK')}</Chip>
                </p>
                <p className="why">{t('doc.keep')}</p>
                <button className="ghost" onClick={() => setReplacing((r) => ({ ...r, [kind]: true }))}>{t('doc.replace')}</button>
              </div>
            );
          }
          return (
            <div className={resendMode && d?.classification.fail ? 'card card--focus' : 'card'} key={kind}>
              <h3>{t(kind === 'id' ? 'doc.idTitle' : 'doc.addrTitle')}</h3>
              <p className="why">{t(kind === 'id' ? 'doc.idWhy' : 'doc.addrWhy')}</p>
              <p>
                {uploading === kind
                  ? t('doc.reading')
                  : d
                    ? (
                        <>
                          {t('doc.sent', { file: d.fileName, v: d.version })}{' '}
                          {d.classification.fail ? <Chip kind="bad" icon="✕">{t('doc.readFail')}</Chip> : <Chip kind="ok" icon="✓">{t('doc.readOK')}</Chip>}
                        </>
                      )
                    : t('doc.none')}
              </p>
              <div className="row row--tight">
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label={t('doc.choose', { title: t(kind === 'id' ? 'doc.idTitle' : 'doc.addrTitle') })} onChange={(e) => onFileChange(kind, e)} />
              </div>
              <button className="ghost" onClick={() => uploadSample(kind)} disabled={!!uploading}>{t('doc.useSample')}</button>
              <p className="err" role="alert">{docErrors[kind]}</p>
            </div>
          );
        })}
        <p className="err" role="alert">{docErrors.docs}</p>
        <div className="row">
          <button className="ghost" onClick={() => goTo(2)}>{t('common.back')}</button>
          <button className="btn" onClick={docsContinue} disabled={!!uploading}>{uploading ? t('doc.reading') : t('common.continue')}</button>
        </div>
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 4: conferir leitura ----------
  if (step === 4) {
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title4')} say={t('chat.q4')} note={adBad ? t('invest.lina.alerta') : t('invest.lina.pensando')}>
        {adBad && (
          <div className="card">
            <h3>
              <Chip kind="warn" icon="!">{t('doc.pendingTitle')}</Chip>
            </h3>
            <p>{t('doc.pendingText', { reason: t('doc.failUnreadable') })}</p>
            <button className="btn" onClick={() => goTo(3)}>{t('doc.pendingResend')}</button>
          </div>
        )}
        {mismatch && (
          <div className="card">
            <h3>
              <Chip kind="warn" icon="!">{t('doc.mismatchTitle')}</Chip>
            </h3>
            <p>{t('doc.mismatchText')}</p>
            <button className="ghost" onClick={useProofAddress}>{t('doc.mismatchUse')}</button>
          </div>
        )}
        {[
          ['id', t('doc.confirmId'), idOk],
          ['addr', t('doc.confirmAddr'), adOk],
        ].map(([k, label, enabled]) => (
          <label className="opt" key={k as string}>
            <input
              type="checkbox"
              checked={k === 'id' ? cf.id : cf.addr}
              disabled={!enabled}
              onChange={(e) => setCf((c) => (k === 'id' ? { ...c, id: e.target.checked } : { ...c, addr: e.target.checked }))}
            />
            <span>
              {label as string}
              {!enabled && <span className="why" style={{ display: 'block', marginTop: 4 }}>{t('doc.confirmLocked')}</span>}
            </span>
          </label>
        ))}
        <p className="err" role="alert">{errors.cf}</p>
        <div className="row">
          <button className="ghost" onClick={() => goTo(3)}>{t('common.back')}</button>
          <button className="btn" onClick={cfContinue}>{t('common.continue')}</button>
        </div>
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 5: declarações ----------
  if (step === 5) {
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title5')} say={t(part === 0 ? 'chat.q5a' : 'chat.q5b')} note={t('invest.lina.cofrinho')}>
        {part === 0 ? (
          <>
        <div className="f">
          <label htmlFor="fiscal">{t('decl.fiscal')}</label>
          <p className="why">{t('decl.fiscalWhy')}</p>
          <select id="fiscal" value={draft.fiscal} aria-invalid={!!errors.fiscal} onChange={(e) => { updateDraft({ fiscal: e.target.value }); clearError('fiscal'); }}>
            <option value="">{t('decl.ph')}</option>
            <option>{t('decl.fiscalOpt1')}</option>
            <option>{t('decl.fiscalOpt2')}</option>
          </select>
          <p className="err" role="alert">{errors.fiscal}</p>
        </div>
        <div className="f">
          <label htmlFor="origem">{t('decl.origem')}</label>
          <p className="why">{t('decl.origemWhy')}</p>
          <select id="origem" value={draft.origem} aria-invalid={!!errors.origem} onChange={(e) => { updateDraft({ origem: e.target.value }); clearError('origem'); }}>
            <option value="">{t('decl.ph')}</option>
            <option>{t('decl.origemOpt1')}</option>
            <option>{t('decl.origemOpt2')}</option>
            <option>{t('decl.origemOpt3')}</option>
            <option>{t('decl.origemOpt4')}</option>
          </select>
          <p className="err" role="alert">{errors.origem}</p>
        </div>
            <div className="row">
              <button className="ghost" onClick={() => goTo(4)}>{t('common.back')}</button>
              <button className="btn" onClick={async () => {
                const next = { fiscal: draft.fiscal ? null : t('decl.errFiscal'), origem: draft.origem ? null : t('decl.errOrigem') };
                setErrors(next);
                if (next.fiscal || next.origem) return;
                await patch({ data: { fiscal: draft.fiscal, origem: draft.origem } });
                setPart(1);
              }}>{t('common.continue')}</button>
            </div>
          </>
        ) : (
          <>
        <div className="card">
          <h3>{t('decl.what')}</h3>
          <ul>
            <li>{t('decl.li1')}</li>
            <li>{t('decl.li2')}</li>
            <li>{t('decl.li3')}</li>
          </ul>
          <label className="opt">
            <input type="checkbox" checked={draft.ack} onChange={(e) => { updateDraft({ ack: e.target.checked }); clearError('ack'); }} />
            <span>{t('decl.ack')}</span>
          </label>
          <p className="err" role="alert">{errors.ack}</p>
        </div>
        <fieldset className="card">
          <legend className="lbl">{t('decl.quizQ')}</legend>
          {[
            ['a', t('decl.quizA')],
            ['b', t('decl.quizB')],
            ['c', t('decl.quizC')],
          ].map(([v, label]) => (
            <label className="opt" key={v}>
              <input type="radio" name="quiz" checked={draft.quiz === v} onChange={() => { updateDraft({ quiz: v }); clearError('quiz'); }} />
              <span>{label}</span>
            </label>
          ))}
          <p className="err" role="alert">{errors.quiz}</p>
        </fieldset>
            <div className="row">
              <button className="ghost" onClick={() => setPart(0)}>{t('common.back')}</button>
              <button className="btn" onClick={dcContinue}>{t('common.continue')}</button>
            </div>
          </>
        )}
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 6: revisar ----------
  if (step === 6) {
    const rows: [string, string, number][] = [
      [t('review.nome'), draft.nome, 1],
      [t('review.cpf'), draft.cpf, 1],
      [t('review.nasc'), formatDate(draft.nasc), 1.1],
      [t('review.email'), draft.email, 1.1],
      [t('review.endereco'), `${draft.rua}, ${draft.num} · ${draft.cep}`, 2],
      [t('review.identidade'), lastDoc('id')?.fileName || '—', 3],
      [t('review.comprovante'), lastDoc('addr')?.fileName || '—', 3],
      [t('review.fiscal'), draft.fiscal, 5],
      [t('review.origem'), draft.origem, 5],
    ];
    return (
      <div className="chat">
        <Progress step={step} />
        {history}
        {typing ? <Typing /> : (
        <Turn title={t('invest.title6')} say={t('chat.q6')} note={t('invest.lina.revisar')}>
        <div className="scroll">
          <table>
            <tbody>
              {rows.map(([label, value, target]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{value}</td>
                  <td>
                    <button className="lk" onClick={() => goTo(Math.floor(target), Math.round((target % 1) * 10))} aria-label={`${t('common.change')} ${label}`}>
                      {t('common.change')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {errors && Object.values(errors).filter(Boolean).length > 0 && (
          <p className="err">{Object.values(errors).filter(Boolean).join(' ')}</p>
        )}
        <div className="row">
          <button className="ghost" onClick={() => goTo(5, 1)}>{t('common.back')}</button>
          <button className="btn" onClick={submit} disabled={busy}>{t('review.send')}</button>
        </div>
        </Turn>
        )}
      </div>
    );
  }

  // ---------- etapa 7: resultado ----------
  const state = app.state;
  const mood = state === 'concluído' ? 'comemorando' : state === 'pendência' ? 'alerta' : 'prancheta';
  const linaText =
    state === 'pendência' ? t('invest.lina.pending') : state === 'concluído' ? t('invest.lina.done') : t('invest.lina.submitted');
  const at = activeTime(app.timing?.activeSeconds);

  return (
    <>
      <Lina mood={mood}>{linaText}</Lina>
      <h1 tabIndex={-1}>
        {state === 'pendência' ? t('doc.pendingTitle') : state === 'concluído' ? t('state.concluido') : t('state.em_analise')}
      </h1>
      <StateTimeline state={state} />
      <div className="card">
        <h3>{t('result.timing', { min: at.min, sec: at.sec })}</h3>
        <p className="why">{t('result.timingWhy')}</p>
      </div>
      <h2>{t('result.checks')}</h2>
      <ChecksTable checks={app.checks} variant="investor" />
      <h2>{t('analyst.history')}</h2>
      <EventLog events={app.events} />
      <div className="row">
        {state === 'pendência' && (
          <button className="btn" onClick={resend}>{t('result.resend')}</button>
        )}
        <button className="ghost" onClick={restart}>{t('nav.reset')}</button>
      </div>
      <p className="why" style={{ marginTop: 16 }}>{t('result.analystHint')}</p>
    </>
  );
}
