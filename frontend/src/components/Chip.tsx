import type { ReactNode } from 'react';

export function Chip({ kind, icon, children }: { kind: 'ok' | 'warn' | 'bad' | 'info'; icon?: string; children: ReactNode }) {
  return (
    <span className={`chip ${kind}`}>
      {icon ? `${icon} ` : ''}
      {children}
    </span>
  );
}
