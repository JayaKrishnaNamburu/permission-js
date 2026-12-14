import type { PermissionResult } from '@permissionjs/react';
import type { ReactNode } from 'react';
import type { CapabilitySpec } from '../lib/capabilities';
import { CodeBlock } from './CodeBlock';
import { CopyButton } from './CopyButton';
import { StatusReadout } from './StatusReadout';

interface CapabilityBandProps {
  spec: CapabilitySpec;
  permission: PermissionResult;
  children: ReactNode;
}

export function CapabilityBand({ spec, permission, children }: CapabilityBandProps) {
  return (
    <section className="band" id={spec.capability} aria-labelledby={`${spec.capability}-title`}>
      <div className="band__main">
        <div className="band__meta">
          <p className="micro band__code">CH {spec.index}</p>
          <h2 className="band__title" id={`${spec.capability}-title`}>
            {spec.name}
          </h2>
          <p className="band__summary">{spec.summary}</p>
        </div>

        <div className="band__apparatus">{children}</div>
      </div>

      <div className="band__status">
        <StatusReadout permission={permission} />
      </div>

      <div className="band__usage">
        <CodeBlock
          code={spec.example}
          header={
            <>
              <span className="micro">Usage</span>
              <span className="code-panel__meta">TS</span>
              <CopyButton text={spec.example} />
            </>
          }
        />
      </div>
    </section>
  );
}
