import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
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

export function InvestorFlow() {
  const { t } = useTranslation();
  const [app, setApp] = useState<Application | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [step, setStep] = useState(0);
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

  // Na conversa, leva a pessoa até a pergunta atual quando a etapa muda.
  useEffect(() => {
    if (step < 2 || step > 6) return;
    const el = document.querySelector('.composer');
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const y = el.getBoundingClientRect().top + window.scrollY - 160;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }, [step]);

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

  async function goTo(n: number) {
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
    if (!app) return;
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

  // Conversa: respostas anteriores viram balões da pessoa, com "Alterar".
  const summaries: Record<number, string> = {
    1: [draft.nome, draft.cpf, formatDate(draft.nasc), draft.email].filter(Boolean).join(' · '),
    2: draft.rua ? `${draft.rua}, ${draft.num} · ${draft.cep}` : '',
    3: [
      lastDoc('id') ? `${t('docType.id')} v${lastDoc('id')!.version} ${lastDoc('id')!.classification.fail ? '✕' : '✓'}` : '',
      lastDoc('addr') ? `${t('docType.addr')} v${lastDoc('addr')!.version} ${lastDoc('addr')!.classification.fail ? '✕' : '✓'}` : '',
    ].filter(Boolean).join(' · '),
    4: t('chat.a4'),
    5: [draft.fiscal, draft.origem].filter(Boolean).join(' · '),
  };
  const history =
    step > 1 && step < 7 ? (
      <ol className="thread" aria-label={t('chat.history')}>
        {[1, 2, 3, 4, 5].filter((n) => n < step).map((n) => (
          <li key={n}>
            <p className="msg-lina">
              <img src={LINA_FACE} alt="" width={28} height={28} />
              <span>{t(`chat.q${n}`)}</span>
            </p>
            <div className="msg-user">
              <span>{summaries[n] || '—'}</span>
              <button type="button" className="msg-edit" onClick={() => goTo(n)} aria-label={`${t('common.change')}: ${t(`steps.${n}`)}`}>
                {t('common.change')}
              </button>
            </div>
          </li>
        ))}
      </ol>
    ) : null;

  // Sem aplicação (ou reiniciada): etapa 0 — escolha de perfil.
  if (!app) {
    return (
      <>
        <Lina mood="ola">{t('invest.lina.ola')}</Lina>
        <h1 tabIndex={-1}>{t('invest.title0')}</h1>
        <p>{t('invest.subtitle0')}</p>
        <p className="lbl">{t('invest.chooseProfile')}</p>
        {profiles.map((p) => (
          <label className="opt" key={p.code}>
            <input type="radio" name="prof" value={p.code} checked={selectedProfile === p.code} onChange={() => setSelectedProfile(p.code)} />
            <span>
              <b>
                {p.code} · {t(`profile.${p.code}.title`)}
              </b>
              <br />
              <span className="why">{t(`profile.${p.code}.desc`)}</span>
            </span>
          </label>
        ))}
        <div className="row">
          <button className="btn" disabled={!selectedProfile || busy} onClick={() => selectedProfile && createApp(selectedProfile)}>
            {t('invest.start')}
          </button>
        </div>
      </>
    );
  }

  // ---------- etapa 1: dados pessoais ----------
  if (step === 1) {
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood="explicando">{t('invest.lina.explicando')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title1')}</h1>
        <Field id="nome" label={t('field.nome')} why={t('field.nomeWhy')} value={draft.nome} error={errors.nome || null} onChange={(v) => { updateDraft({ nome: v }); clearError('nome'); }} />
        <Field id="cpf" label={t('field.cpf')} why={t('field.cpfWhy')} value={draft.cpf} error={errors.cpf || null} inputMode="numeric" maxLength={14} onChange={(v) => { updateDraft({ cpf: maskCPF(v) }); clearError('cpf'); }} />
        <Field id="nasc" label={t('field.nasc')} why={t('field.nascWhy')} value={draft.nasc} error={errors.nasc || null} type="date" onChange={(v) => { updateDraft({ nasc: v }); clearError('nasc'); }} />
        <Field id="email" label={t('field.email')} why={t('field.emailWhy')} value={draft.email} error={errors.email || null} onChange={(v) => { updateDraft({ email: v }); clearError('email'); }} />
        <div className="row">
          <button className="ghost" onClick={() => goTo(0)}>{t('common.back')}</button>
          <button className="btn" onClick={async () => { if (validateStepFields(['nome', 'cpf', 'nasc', 'email'])) { await patch({ data: { nome: draft.nome, cpf: draft.cpf, nasc: draft.nasc, email: draft.email } }); await goTo(2); } }}>{t('common.continue')}</button>
        </div>
        </section>
      </>
    );
  }

  // ---------- etapa 2: endereço ----------
  if (step === 2) {
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood="explicando">{t('invest.lina.endereco')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title2')}</h1>
        <Field id="cep" label={t('field.cep')} why={t('field.cepWhy')} value={draft.cep} error={errors.cep || null} inputMode="numeric" maxLength={9} onChange={(v) => { updateDraft({ cep: maskCEP(v) }); clearError('cep'); }} />
        <Field id="rua" label={t('field.rua')} why={t('field.ruaWhy')} value={draft.rua} error={errors.rua || null} onChange={(v) => { updateDraft({ rua: v }); clearError('rua'); }} />
        <Field id="num" label={t('field.num')} why={t('field.numWhy')} value={draft.num} error={errors.num || null} onChange={(v) => { updateDraft({ num: v }); clearError('num'); }} />
        <div className="row">
          <button className="ghost" onClick={() => goTo(1)}>{t('common.back')}</button>
          <button className="btn" onClick={async () => { if (validateStepFields(['cep', 'rua', 'num'])) { await patch({ data: { cep: draft.cep, rua: draft.rua, num: draft.num } }); await goTo(3); } }}>{t('common.continue')}</button>
        </div>
        </section>
      </>
    );
  }

  // ---------- etapa 3: documentos ----------
  if (step === 3) {
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood="prancheta">{t('invest.lina.prancheta')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title3')}</h1>
        {(['id', 'addr'] as const).map((kind) => {
          const d = lastDoc(kind);
          return (
            <div className="card" key={kind}>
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
              <button className="ghost" onClick={() => uploadSample(kind)}>{t('doc.useSample')}</button>
              <p className="err" role="alert">{docErrors[kind]}</p>
            </div>
          );
        })}
        <p className="err" role="alert">{docErrors.docs}</p>
        <div className="row">
          <button className="ghost" onClick={() => goTo(2)}>{t('common.back')}</button>
          <button className="btn" onClick={docsContinue} disabled={!!uploading}>{uploading ? t('doc.reading') : t('common.continue')}</button>
        </div>
        </section>
      </>
    );
  }

  // ---------- etapa 4: conferir leitura ----------
  if (step === 4) {
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood={adBad ? 'alerta' : 'pensando'}>{adBad ? t('invest.lina.alerta') : t('invest.lina.pensando')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title4')}</h1>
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
        </section>
      </>
    );
  }

  // ---------- etapa 5: declarações ----------
  if (step === 5) {
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood="cofrinho">{t('invest.lina.cofrinho')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title5')}</h1>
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
          <button className="ghost" onClick={() => goTo(4)}>{t('common.back')}</button>
          <button className="btn" onClick={dcContinue}>{t('common.continue')}</button>
        </div>
        </section>
      </>
    );
  }

  // ---------- etapa 6: revisar ----------
  if (step === 6) {
    const rows: [string, string, number][] = [
      [t('review.nome'), draft.nome, 1],
      [t('review.cpf'), draft.cpf, 1],
      [t('review.nasc'), formatDate(draft.nasc), 1],
      [t('review.email'), draft.email, 1],
      [t('review.endereco'), `${draft.rua}, ${draft.num} · ${draft.cep}`, 2],
      [t('review.identidade'), lastDoc('id')?.fileName || '—', 3],
      [t('review.comprovante'), lastDoc('addr')?.fileName || '—', 3],
      [t('review.fiscal'), draft.fiscal, 5],
      [t('review.origem'), draft.origem, 5],
    ];
    return (
      <>
        <Progress step={step} />
        {history}
        <Lina mood="prancheta">{t('invest.lina.revisar')}</Lina>
        <section className="composer">
        <h1 tabIndex={-1}>{t('invest.title6')}</h1>
        <div className="scroll">
          <table>
            <tbody>
              {rows.map(([label, value, target]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{value}</td>
                  <td>
                    <button className="lk" onClick={() => goTo(target)} aria-label={`${t('common.change')} ${label}`}>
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
          <button className="ghost" onClick={() => goTo(5)}>{t('common.back')}</button>
          <button className="btn" onClick={submit} disabled={busy}>{t('review.send')}</button>
        </div>
        </section>
      </>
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
