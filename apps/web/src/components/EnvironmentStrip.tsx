import type { CapabilityDiagnostic } from '@permissionjs/core';
import { type BrowserInfo, getBrowserInfo } from '@permissionjs/core/browser';

type FactTone = 'ok' | 'warn' | 'plain';

interface Fact {
  label: string;
  value: string;
  tone: FactTone;
}

function browserLabel(info: BrowserInfo | null): string {
  if (!info) {
    return 'Unknown';
  }

  switch (info.name) {
    case 'chrome':
      return 'Chrome';
    case 'safari':
      return 'Safari';
    case 'firefox':
      return 'Firefox';
    case 'edge':
      return 'Edge';
    case 'opera':
      return 'Opera';
    case 'samsung-internet':
      return 'Samsung Internet';
    default:
      return 'Other';
  }
}

function buildFacts(diagnostic: CapabilityDiagnostic | null): Fact[] {
  const secure = diagnostic?.secureContext;
  const embedded = diagnostic?.inIframe;
  const policySource = diagnostic?.policy.source;

  return [
    {
      label: 'Context',
      value: secure === undefined ? '—' : secure ? 'Secure' : 'Insecure',
      tone: secure === undefined ? 'plain' : secure ? 'ok' : 'warn',
    },
    {
      label: 'Frame',
      value: embedded === undefined ? '—' : embedded ? 'Embedded' : 'Top level',
      tone: 'plain',
    },
    {
      label: 'Policy',
      value:
        policySource === undefined
          ? '—'
          : policySource === 'feature-policy'
            ? 'Queryable'
            : 'Not exposed',
      tone: 'plain',
    },
    {
      label: 'Browser',
      value: browserLabel(getBrowserInfo()),
      tone: 'plain',
    },
  ];
}

export function EnvironmentStrip({ diagnostic }: { diagnostic: CapabilityDiagnostic | null }) {
  return (
    <section className="environment" aria-label="Browser environment">
      <div className="page environment__grid">
        <p className="micro environment__heading">Environment</p>
        {buildFacts(diagnostic).map((fact) => (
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
