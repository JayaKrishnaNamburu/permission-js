import type { StorageAccessHandle } from '@permissionjs/core';
import { usePermissionsClient } from '@permissionjs/react';
import { useEffect, useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import type { ActionOutput } from '../lib/output';
import { outputError, outputResult } from '../lib/output';
import { canAttempt, timeStamp } from '../lib/status';
import type { DemoProps } from './types';

export function StorageAccessDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [handle, setHandle] = useState<StorageAccessHandle | null>(null);
  const [access, setAccess] = useState<boolean | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  useEffect(() => {
    if (!permission.status?.available) {
      setHandle(null);
      return;
    }

    // Acquire before the gesture so the click can call requestStorageAccess()
    // in the same task as Safari requires.
    let active = true;
    client.storageAccess
      .acquire()
      .then((next) => {
        if (active) {
          setHandle(next);
        }
      })
      .catch(() => {
        if (active) {
          setHandle(null);
        }
      });

    return () => {
      active = false;
    };
  }, [client, permission.status?.available]);

  async function requestAccess() {
    if (!handle) {
      return;
    }

    setBusy(true);
    setOutput(null);

    try {
      // Called directly in the click task; Safari requires the user gesture.
      await handle.requestStorageAccess();
      const hasAccess = await handle.hasAccess();
      setAccess(hasAccess);
      setCheckedAt(timeStamp());
      setOutput(outputResult(hasAccess ? 'Granted' : 'Inactive', { hasAccess }));
      permission.refresh();
    } catch (cause) {
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function checkAccess() {
    setBusy(true);
    setOutput(null);

    try {
      const nextHandle = handle ?? (await client.storageAccess.acquire());
      const hasAccess = await nextHandle.hasAccess();
      setAccess(hasAccess);
      setCheckedAt(timeStamp());
      setOutput(outputResult('Checked', { hasAccess }));
      permission.refresh();
    } catch (cause) {
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  const status = busy
    ? 'Working'
    : access === true
      ? 'Active'
      : access === false
        ? 'Inactive'
        : 'Idle';
  const tone = busy ? 'wait' : access === true ? 'done' : access === false ? 'warn' : 'idle';
  const frame = window.self !== window.top ? 'Embedded' : 'Top level';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <div className="datum-grid">
          <div className="datum">
            <span className="micro">Frame access</span>
            <span className="datum__value">
              {access === null ? '—' : access ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="datum">
            <span className="micro">Context</span>
            <span className="datum__value">{frame}</span>
          </div>
        </div>
        <p className="controls__hint">
          Storage Access is for cross-site content in a third-party iframe. Top-level pages may not
          need it.
        </p>

        <div className="controls">
          <ActionButton
            onClick={requestAccess}
            disabled={busy || !handle || !canAttempt(permission.status)}
          >
            Request access
          </ActionButton>
          <ActionButton
            variant="secondary"
            onClick={checkAccess}
            disabled={busy || !canAttempt(permission.status)}
          >
            Check access
          </ActionButton>
          <span className="controls__hint">
            {checkedAt ? `Checked at ${checkedAt}` : 'Request from a click.'}
          </span>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
