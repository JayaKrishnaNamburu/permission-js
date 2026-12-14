import type { CapabilityDiagnostic } from '@permissionjs/core';

type FactTone = 'ok' | 'warn' | 'plain';

interface Fact {
  label: string;
  value: string;
  tone: FactTone;
}

function isEmbedded(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function browserName(): string {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  if (!ua) {
    return 'Unknown';
  }
  if (/Firefox\/|FxiOS\//.test(ua)) {
    return 'Firefox';
  }
  if (/Edg\//.test(ua)) {
    return 'Edge';
  }
  if (/OPR\//.test(ua)) {
    return 'Opera';
  }
  if (/Chrome\/|Chromium\/|CriOS\//.test(ua)) {
    return 'Chromium';
  }
  if (/Safari\//.test(ua)) {
    return 'Safari';
  }
  return 'Unknown';
}

function policyReported(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return Boolean((document as Document & { featurePolicy?: unknown }).featurePolicy);
}

function buildFacts(diagnostic: CapabilityDiagnostic | null): Fact[] {
  const secure =
    diagnostic?.secureContext ??
    (typeof window !== 'undefined' ? (window.isSecureContext ?? false) : false);
  const embedded = diagnostic?.inIframe ?? isEmbedded();
  const policy = diagnostic ? diagnostic.policy.source === 'feature-policy' : policyReported();

  return [
    {
      label: 'Context',
      value: secure ? 'Secure' : 'Insecure',
      tone: secure ? 'ok' : 'warn',
    },
    {
      label: 'Frame',
      value: embedded ? 'Embedded' : 'Top level',
      tone: 'plain',
    },
    {
      label: 'Policy',
      value: policy ? 'Queryable' : 'Not exposed',
      tone: 'plain',
    },
    {
      label: 'Browser',
      value: browserName(),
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
