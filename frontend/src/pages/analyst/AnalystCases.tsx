import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { formatDate, stateKey } from '../../lib/format';
import type { CaseSummary } from '../../types';
import { Chip } from '../../components/Chip';
import { Lina } from '../../components/Lina';

export function AnalystCases() {
  const { t } = useTranslation();
  const [cases, setCases] = useState<CaseSummary[] | null>(null);

  useEffect(() => {
    api.get('/api/analyst/cases').then((d) => setCases(d.cases)).catch(() => setCases([]));
  }, []);

  if (cases === null) {
    return <p className="muted">…</p>;
  }

  if (!cases.length) {
    return (
      <>
        <Lina mood="prancheta">{t('analyst.empty')}</Lina>
        <p className="empty">{t('analyst.empty')}</p>
      </>
    );
  }

  return (
    <>
      <h1>{t('analyst.title')}</h1>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>{t('analyst.profile')}</th>
              <th>{t('analyst.owner')}</th>
              <th>{t('review.nome')}</th>
              <th>{t('analyst.colVerificacao')}</th>
              <th>{t('analyst.history')}</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c) => (
              <tr key={c.id}>
                <td>{c.profile}</td>
                <td>{c.owner_name}</td>
                <td>
                  <Link to={`/analyst/${c.id}`}>{c.nome}</Link>
                </td>
                <td>
                  <Chip kind={c.state === 'concluído' ? 'ok' : c.state === 'pendência' ? 'warn' : 'info'}>{t(`state.${stateKey(c.state)}`)}</Chip>
                </td>
                <td>{formatDate(c.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
