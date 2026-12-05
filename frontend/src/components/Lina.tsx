import type { ReactNode } from 'react';
import linaImages from '../assets/lina.json';

const EXPRESSIONS = linaImages as Record<string, string>;

export type LinaMood = keyof typeof EXPRESSIONS | string;

export function Lina({ mood, children }: { mood: LinaMood; children: ReactNode }) {
  const src = EXPRESSIONS[mood] || EXPRESSIONS.ola;
  return (
    <div className="lina">
      <img src={src} alt="" width={84} />
      <p className="bub">{children}</p>
    </div>
  );
}
