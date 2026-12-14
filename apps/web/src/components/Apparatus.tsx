import type { ReactNode } from 'react';

export type ApparatusTone = 'idle' | 'wait' | 'live' | 'done' | 'warn';

interface ApparatusProps {
  label: string;
  status: string;
  tone?: ApparatusTone;
  children: ReactNode;
}

export function Apparatus({ label, status, tone = 'idle', children }: ApparatusProps) {
  return (
    <div className="apparatus">
      <div className="apparatus__bar">
        <span className="micro">{label}</span>
        <span className={`apparatus__status apparatus__status--${tone}`}>
          <span className="apparatus__status-mark" aria-hidden="true" />
          {status}
        </span>
      </div>
      <div className="apparatus__body">{children}</div>
    </div>
  );
}
