import type { CapabilityStatus } from '@permissionjs/core';

type FactTone = 'ok' | 'warn' | 'plain';

interface Fact {
  label: string;
  value: string;
  tone: FactTone;
}

function buildFacts(status: CapabilityStatus | null): Fact[] {
  return [
    {
      label: 'Context',
      value: status?.context ?? '—',
      tone: 'plain',
    },
    {
      label: 'State',
      value: status?.state ?? '—',
      tone: 'plain',
    },
    {
      label: 'Available',
      value: status ? (status.available ? 'Yes' : 'No') : '—',
      tone: status ? (status.available ? 'ok' : 'warn') : 'plain',
    },
    {
      label: 'Reason',
      value: status?.reason ?? '—',
      tone: 'plain',
    },
  ];
}

export function EnvironmentStrip({ status }: { status: CapabilityStatus | null }) {
  return (
    <section className="environment" aria-label="Browser environment">
      <div className="page environment__grid">
        <p className="micro environment__heading">Environment</p>
        {buildFacts(status).map((fact) => (
          <div className="environment__fact" key={fact.label}>
            <span className="micro">{fact.label}</span>
            <span className={`environment__value environment__value--${fact.tone}`}>
              {fact.value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
