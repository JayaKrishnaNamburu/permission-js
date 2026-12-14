import type { PermissionResult } from '@permissionjs/react';
import { diagnosticReason, policyLabel, readoutState, stateLabel, yesNo } from '../lib/diagnostics';
import { ActionButton } from './ActionButton';
import { StateLamp } from './StateLamp';

export function DiagnosticReadout({ permission }: { permission: PermissionResult }) {
  const { diagnostic, loading, refresh } = permission;
  const state = readoutState(diagnostic, loading);
  const reason = loading ? 'Reading the browser state…' : diagnosticReason(diagnostic);
  const advice = diagnostic?.advice ?? [];

  return (
    <div className="readout">
      <div className="readout__head">
        <span className="readout__state">
          <StateLamp state={state} size="md" />
          <span className={`state-label state-label--${state}`}>{stateLabel(state)}</span>
        </span>
        <ActionButton variant="link" onClick={refresh}>
          Re-inspect
        </ActionButton>
      </div>

      <p className="readout__reason">{reason}</p>

      <dl className="readout__facts">
        <dt>Supported</dt>
        <dd>{yesNo(diagnostic?.supported)}</dd>
        <dt>Queryable</dt>
        <dd>{yesNo(diagnostic?.queryable)}</dd>
        <dt>Can request</dt>
        <dd>{yesNo(diagnostic?.canRequest)}</dd>
        <dt>Activation</dt>
        <dd>{yesNo(diagnostic?.userActivation)}</dd>
        <dt>Policy</dt>
        <dd>{policyLabel(diagnostic?.policy)}</dd>
      </dl>

      {advice.length > 0 ? (
        <div className="readout__advice">
          <p className="micro">Advice</p>
          <ul>
            {advice.map((item) => (
              <li key={item.id}>{item.message}</li>
            ))}
          </ul>
        </div>
      ) : loading ? null : (
        <p className="readout__clear">No remediation needed.</p>
      )}
    </div>
  );
}
