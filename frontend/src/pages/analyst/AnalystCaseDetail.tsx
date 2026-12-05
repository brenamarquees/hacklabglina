import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Application, AskAnswer } from '../../types';
import { Chip } from '../../components/Chip';
import { Lina } from '../../components/Lina';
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

  return (
    <>
      <p>
        <Link to="/analyst">← {t('analyst.title')}</Link>
      </p>
      <Lina mood="prancheta">{t('analyst.caseName', { profile: app.profile || '—', name: app.data.nome })}</Lina>
      <h1 tabIndex={-1}>{t('analyst.caseName', { profile: app.profile || '—', name: app.data.nome })}</h1>
      {app.owner && (
        <p className="why">
          {t('analyst.owner')}: {app.owner.name} · {app.owner.email}
        </p>
      )}
      <StateTimeline state={app.state} />

      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn" disabled={app.state === 'concluído'} onClick={() => decide('ok')}>
          {t('analyst.approve')}
        </button>
        <button className="ghost" disabled={app.state === 'pendência'} onClick={() => decide('pend')}>
          {t('analyst.requestProof')}
        </button>
      </div>

      <h2>{t('analyst.parecer')}</h2>
      <ChecksTable checks={app.checks} variant="analyst" />

      <h2>{t('analyst.vault')}</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>{t('analyst.vaultType')}</th>
              <th>{t('analyst.vaultFile')}</th>
              <th>{t('analyst.vaultVersion')}</th>
              <th>{t('analyst.vaultFields')}</th>
              <th>{t('analyst.vaultValidity')}</th>
            </tr>
          </thead>
          <tbody>
            {app.documents.map((d) => (
              <tr key={d.id}>
                <th scope="row">{t(`docType.${d.kind}`)}</th>
                <td>{d.fileName}</td>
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

      <h2>{t('analyst.checklist')}</h2>
      <p>
        {checklist.map(([label, ok]) => (
          <Chip key={label} kind={ok ? 'ok' : 'bad'} icon={ok ? '✓' : '✕'}>
            {label}
            {!ok && t('analyst.missingSuffix')}
          </Chip>
        ))}
      </p>

      <h2>{t('analyst.askTitle')}</h2>
      <div className="f">
        <label htmlFor="q">{t('analyst.askTitle')}</label>
        <input id="q" type="text" value={question} placeholder={t('analyst.askPh')} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} />
      </div>
      <button className="btn" onClick={ask}>{t('analyst.askButton')}</button>
      {answer && (
        <p className="card" role="status">{askAnswerText(answer, t)}</p>
      )}

      <h2>{t('analyst.history')}</h2>
      <EventLog events={app.events} />
    </>
  );
}
