import type { PermissionSnapshot } from '@permissionjs/core';
import { usePermissionsClient } from '@permissionjs/react';
import { useEffect, useState } from 'react';
import { CAPABILITIES, type CapabilitySpec } from '../lib/capabilities';
import { diagnosticReason, readoutState, stateLabel, timeStamp } from '../lib/diagnostics';
import { ActionButton } from './ActionButton';
import { CodeBlock } from './CodeBlock';
import { CopyButton } from './CopyButton';
import { StateLamp } from './StateLamp';

const RESET_ADVICE_ID = 'reset-in-browser-settings';

const SNAPSHOT_EXAMPLE = `const client = new PermissionClient();
const snapshot = await client.snapshot();

if (client.canReset()) {
  await client.reset('camera');
}`;

export function SnapshotPanel({ onRefresh }: { onRefresh: () => void }) {
  const client = usePermissionsClient();
  const [snapshot, setSnapshot] = useState<PermissionSnapshot | null>(null);
  const [capturedAt, setCapturedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canReset = client.canReset();

  useEffect(() => {
    let active = true;

    client
      .snapshot()
      .then((next) => {
        if (!active) {
          return;
        }
        setSnapshot(next);
        setCapturedAt(timeStamp());
      })
      .catch(() => {
        if (active) {
          setNotice('The browser did not return a snapshot.');
        }
      });

    return () => {
      active = false;
    };
  }, [client]);

  async function capture() {
    setBusy(true);
    setNotice(null);

    try {
      const next = await client.snapshot();
      setSnapshot(next);
      setCapturedAt(timeStamp());
    } catch {
      setNotice('The browser did not return a snapshot.');
    } finally {
      setBusy(false);
    }
  }

  async function reset(spec: CapabilitySpec) {
    setBusy(true);
    setNotice(null);

    try {
      const result = await client.reset(spec.capability);

      if (result.reset) {
        setSnapshot((current) =>
          current ? { ...current, [spec.capability]: result.diagnostic } : current,
        );
        setCapturedAt(timeStamp());
        setNotice(
          `Reset ${spec.name}. The browser now reports ${stateLabel(
            readoutState(result.diagnostic, false),
          )}.`,
        );
        onRefresh();
      } else {
        const advice = result.diagnostic.advice.find((item) => item.id === RESET_ADVICE_ID);
        setNotice(advice?.message ?? `The browser did not reset ${spec.name}.`);
      }
    } catch {
      setNotice(`The reset request for ${spec.name} failed.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="snapshot" aria-labelledby="snapshot-title">
      <div className="snapshot__bar">
        <div className="snapshot__heading">
          <p className="micro">Snapshot</p>
          <h2 className="snapshot__title" id="snapshot-title">
            Current state
          </h2>
        </div>
        <div className="snapshot__actions">
          <span className="snapshot__time">
            {capturedAt ? `Captured ${capturedAt}` : 'Capturing…'}
          </span>
          <ActionButton variant="secondary" onClick={capture} disabled={busy}>
            {busy ? 'Working…' : 'Capture snapshot'}
          </ActionButton>
        </div>
      </div>

      <div className="snapshot__grid">
        {CAPABILITIES.map((spec) => {
          const diagnostic = snapshot?.[spec.capability];
          const state = diagnostic ? readoutState(diagnostic, false) : 'reading';

          return (
            <div className="snapshot__cell" key={spec.capability}>
              <div className="snapshot__cell-head">
                <span className="micro">{spec.name}</span>
                {canReset ? (
                  <ActionButton
                    variant="link"
                    onClick={() => reset(spec)}
                    disabled={busy}
                    aria-label={`Reset ${spec.name} permission`}
                  >
                    Reset
                  </ActionButton>
                ) : null}
              </div>
              <p className="snapshot__state">
                <StateLamp state={state} />
                <span className={`state-label state-label--${state}`}>{stateLabel(state)}</span>
              </p>
              <p className="snapshot__reason">
                {diagnostic ? diagnosticReason(diagnostic) : 'Reading…'}
              </p>
            </div>
          );
        })}
      </div>

      <div className="snapshot__foot">
        <div>
          <p className="snapshot__note">
            One batch read with <code>snapshot()</code>. It inspects only, so it never prompts.
          </p>
          <p className="snapshot__note" role="status">
            {notice ??
              (canReset
                ? 'Reset is available in this browser.'
                : 'Reset is unavailable: this browser does not expose permissions.revoke().')}
          </p>
        </div>
        <CodeBlock
          className="snapshot__code"
          code={SNAPSHOT_EXAMPLE}
          header={
            <>
              <span className="micro">Snapshot API</span>
              <span className="code-panel__meta">TS</span>
              <CopyButton text={SNAPSHOT_EXAMPLE} />
            </>
          }
        />
      </div>
    </section>
  );
}
