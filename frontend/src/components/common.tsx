import { useTranslation, type TFunction } from 'react-i18next';
import type { AppEvent, AskAnswer, Check } from '../types';
import { formatTime, stateKey } from '../lib/format';
import { Chip } from './Chip';

const STATES = ['rascunho', 'enviado', 'em análise', 'pendência', 'concluído'];

export function StateTimeline({ state }: { state: string }) {
  const { t } = useTranslation();
  return (
    <div className="tl" aria-label={t('state.' + stateKey(state))}>
      {STATES.map((s, i) => (
        <span key={s} className="chip" data-done={i < STATES.indexOf(state) ? 'true' : undefined} aria-current={s === state ? 'step' : undefined}>
          {t('state.' + stateKey(s))}
        </span>
      ))}
    </div>
  );
}

function checkEvidence(c: Check, t: TFunction): string {
  const ev = c.evidence || {};
  const base = `check.${c.key}`;
  if (ev.available === false) return t(`${base}.evNone`);
  return t(`${base}.ev`, { ...ev, origem: ev.origem || '—' });
}

export function ChecksTable({ checks, variant }: { checks: Check[]; variant: 'investor' | 'analyst' }) {
  const { t } = useTranslation();
  return (
    <div className="scroll">
      <table>
        {variant === 'analyst' && (
          <thead>
            <tr>
              <th>{t('analyst.colVerificacao')}</th>
              <th>{t('analyst.colQuem')}</th>
              <th>{t('analyst.colEvidencia')}</th>
            </tr>
          </thead>
        )}
        <tbody>
          {checks.map((c) => {
            const label = t(`check.${c.key}.label`);
            const ev = checkEvidence(c, t);
            if (variant === 'analyst') {
              return (
                <tr key={c.key}>
                  <th scope="row">{label}</th>
                  <td>
                    {c.automatic ? (
                      c.ok ? <Chip kind="ok" icon="✓">{t('chip.autoOK')}</Chip> : <Chip kind="warn" icon="!">{t('chip.divergence')}</Chip>
                    ) : (
                      <Chip kind="human" icon="●">{t('chip.human')}</Chip>
                    )}
                  </td>
                  <td>{ev}</td>
                </tr>
              );
            }
            return (
              <tr key={c.key}>
                <th scope="row">{label}</th>
                <td>
                  {c.automatic ? (
                    c.ok ? <Chip kind="ok" icon="✓">{t('chip.autoOK')}</Chip> : <Chip kind="warn" icon="!">{t('chip.review')}</Chip>
                  ) : (
                    <Chip kind="human" icon="●">{t('chip.human')}</Chip>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function EventLog({ events }: { events: AppEvent[] }) {
  const { t } = useTranslation();
  return (
    <ol className="log">
      {events.map((e) => {
        const params: Record<string, string> = { ...e.params };
        if (params.kind) params.type = t(`docType.${params.kind}`);
        return (
          <li key={e.id}>
            <b>{t(`who.${e.who}`)}</b> · {formatTime(e.createdAt)} — {t(`event.${e.key}`, params)}
          </li>
        );
      })}
    </ol>
  );
}

function confidence(conf?: number): string {
  return `${Math.round((conf ?? 0) * 100)}%`;
}

// Constrói o texto traduzido da resposta do "pergunte ao cofre".
export function askAnswerText(answer: AskAnswer, t: TFunction): string {
  switch (answer.kind) {
    case 'address':
    case 'cpf':
    case 'name': {
      const field = answer.kind === 'address' ? 'address' : answer.kind;
      const src = answer.source
        ? t(`ask.src_${answer.source.kind}`, { v: String(answer.source.version) })
        : '';
      return t(`ask.${field}`, { value: answer.value, source: src, conf: confidence(answer.confidence) });
    }
    case 'no_address':
      return t('ask.no_address');
    case 'no_id':
      return t('ask.no_id');
    case 'missing': {
      const list = (answer.missing || [])
        .map((m) => (m === 'id' ? t('ask.missingId') : m === 'addr' ? t('ask.missingAddr') : t('ask.missingOrigem')))
        .join(', ');
      if (!list) return t('ask.missingNone');
      const validity = answer.validity ? answer.validity.split('-').reverse().join('/') : '—';
      return t('ask.missing', { list, validity });
    }
    default:
      return t('ask.notfound');
  }
}
