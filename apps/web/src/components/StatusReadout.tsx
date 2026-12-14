import type { PermissionResult } from '@permissionjs/react';
import { readoutState, stateLabel, statusReason, yesNo } from '../lib/status';
import { ActionButton } from './ActionButton';
import { StateLamp } from './StateLamp';

export function StatusReadout({ permission }: { permission: PermissionResult }) {
  const { status, loading, refresh } = permission;
  const state = readoutState(status, loading);
  const reason = loading ? 'Reading the browser state…' : statusReason(status);

  return (
    <div className="readout">
      <div className="readout__head">
        <span className="readout__state">
          <StateLamp state={state} size="md" />
          <span className={`state-label state-label--${state}`}>{stateLabel(state)}</span>
        </span>
        <ActionButton variant="link" onClick={refresh}>
          Re-query
        </ActionButton>
      </div>

      <p className="readout__reason">{reason}</p>

      <dl className="readout__facts">
        <dt>State</dt>
        <dd>{status?.state ?? '—'}</dd>
        <dt>Reason</dt>
        <dd>{status?.reason ?? '—'}</dd>
        <dt>Available</dt>
        <dd>{yesNo(status?.available)}</dd>
        <dt>Context</dt>
        <dd>{status?.context ?? '—'}</dd>
      </dl>
    </div>
  );
}
