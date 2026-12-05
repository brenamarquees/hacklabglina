import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Application, AskAnswer } from '../../types';
import { Chip } from '../../components/Chip';
import { ChecksTable, EventLog, StateTimeline, askAnswerText } from '../../components/common';

function lastOk(docs: Application['documents'], kind: 'id' | 'addr') {
  return [...docs].reverse().find((d) => d.kind === kind && !d.classification.fail);
}

export function AnalystCaseDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const [app, setApp] = useState<(Application & { owner?: { name: string; email: string } }) | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<AskAnswer | null>(null);

  const load = useCallback(async () => {
    const d = await api.get(`/api/analyst/cases/${id}`);
    setApp(d.application);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!app) {
    return <p className="muted">…</p>;
  }

  async function decide(action: 'ok' | 'pend') {
    const d = await api.post(`/api/analyst/cases/${app!.id}/decide`, { action });
    setApp(d.application);
  }

  async function ask() {
    if (!question.trim()) return;
    const d = await api.post(`/api/analyst/cases/${app!.id}/ask`, { question });
    setAnswer(d.answer);
  }

  const idOk = lastOk(app.documents, 'id');
  const adOk = lastOk(app.documents, 'addr');
  const checklist: [string, boolean][] = [
    [t('analyst.checklistFicha'), !!app.data.nome],
    [t('analyst.checklistId'), !!idOk],
    [t('analyst.checklistAddr'), !!adOk],
    [t('analyst.checklistOrigem'), !!app.data.origem],
  ];

  const nAuto = app.checks.filter((c) => c.automatic && c.ok).length;
  const nWarn = app.checks.filter((c) => c.automatic && !c.ok).length;
  const nHuman = app.checks.filter((c) => !c.automatic).length;

  return (
    <>
      <Link className="back" to="/analyst">← {t('analyst.title')}</Link>
      <div className="case-head">
        <div>
          <h1 tabIndex={-1}>{t('analyst.caseName', { profile: app.profile || '—', name: app.data.nome })}</h1>
          {app.owner && (
            <p className="why">
              {t('analyst.owner')}: {app.owner.name} · {app.owner.email}
            </p>
          )}
        </div>
        <div className="row" style={{ marginTop: 0 }}>
          <button className="ghost" disabled={app.state === 'pendência'} onClick={() => decide('pend')}>
            {t('analyst.requestProof')}
          </button>
          <button className="btn" disabled={app.state === 'concluído'} onClick={() => decide('ok')}>
            {t('analyst.approve')}
          </button>
        </div>
      </div>
      <StateTimeline state={app.state} />

      <div className="counters">
        <div className="counter auto"><b>{nAuto}</b><span>{t('counters.auto', { count: nAuto })}</span></div>
        <div className="counter warn"><b>{nWarn}</b><span>{t('counters.warn', { count: nWarn })}</span></div>
        <div className="counter human"><b>{nHuman}</b><span>{t('counters.human', { count: nHuman })}</span></div>
      </div>

      <div className="case-grid">
        <div>
          <h2>{t('analyst.parecer')}</h2>
          <ChecksTable checks={app.checks} variant="analyst" />

          <h2>{t('analyst.vault')}</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>{t('analyst.vaultType')}</th>
                  <th>{t('analyst.vaultVersion')}</th>
                  <th>{t('analyst.vaultFields')}</th>
                  <th>{t('analyst.vaultValidity')}</th>
                </tr>
              </thead>
              <tbody>
                {app.documents.map((d) => (
                  <tr key={d.id}>
                    <th scope="row">
                      {t(`docType.${d.kind}`)}
                      <span className="why" style={{ display: 'block', margin: 0, fontWeight: 400 }}>{d.fileName}</span>
                    </th>
                    <td>v{d.version}</td>
                    <td>
                      {d.classification.fail ? (
                        <Chip kind="bad" icon="✕">{t('doc.readFail')}: {t('doc.failUnreadable')}</Chip>
                      ) : d.kind === 'id' ? (
                        `${d.classification.nome} · ${d.classification.cpf} (${Math.round((d.classification.conf || 0) * 100)}%)`
                      ) : (
                        `${d.classification.end} (${Math.round((d.classification.conf || 0) * 100)}%)`
                      )}
                    </td>
                    <td>{d.classification.fail ? '—' : formatDate(d.classification.validade || '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2>{t('analyst.askTitle')}</h2>
          <div className="card">
            <label htmlFor="q" className="why">{t('analyst.askPh')}</label>
            <div className="ask-row">
              <input id="q" type="text" value={question} placeholder={t('analyst.askPh')} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} />
              <button className="btn" onClick={ask}>{t('analyst.askButton')}</button>
            </div>
            {answer && (
              <p className="card answer" role="status" style={{ marginBottom: 0, boxShadow: 'none' }}>{askAnswerText(answer, t)}</p>
            )}
          </div>

          <h2>{t('analyst.checklist')}</h2>
          <div className="card">
            {checklist.map(([label, ok]) => (
              <Chip key={label} kind={ok ? 'ok' : 'bad'} icon={ok ? '✓' : '✕'}>
                {label}
                {!ok && t('analyst.missingSuffix')}
              </Chip>
            ))}
          </div>

          <h2>{t('analyst.history')}</h2>
          <EventLog events={app.events} />
        </div>
      </div>
    </>
  );
}
