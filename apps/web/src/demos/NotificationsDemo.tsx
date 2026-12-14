import { usePermissionsClient } from '@permissionjs/react';
import { useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import type { ActionOutput } from '../lib/output';
import { outputError, outputNotificationResult, outputResult } from '../lib/output';
import { canAttempt, timeStamp } from '../lib/status';
import type { DemoProps } from './types';

export function NotificationsDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [result, setResult] = useState<NotificationPermission | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  const granted = result === 'granted' || permission.status?.state === 'granted';

  async function request() {
    setBusy(true);
    setOutput(null);

    try {
      const notifications = await client.notifications.acquire();
      const next = await notifications.requestPermission();
      setResult(next);
      setOutput(outputNotificationResult(next));
      permission.refresh();
    } catch (cause) {
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    setOutput(null);

    try {
      const notifications = await client.notifications.acquire();
      notifications.create('@permissionjs', {
        body: 'A test notification from the capability bench.',
        tag: 'permissionjs-bench',
      });
      setSentAt(timeStamp());
      setOutput(
        outputResult('Sent', {
          delivered: true,
          title: '@permissionjs',
          body: 'A test notification from the capability bench.',
          tag: 'permissionjs-bench',
        }),
      );
    } catch (cause) {
      setOutput(outputError(cause));
    }
  }

  const status = busy
    ? 'Requesting'
    : sentAt
      ? 'Sent'
      : result === 'denied'
        ? 'Denied'
        : granted
          ? 'Granted'
          : 'Idle';
  const tone = busy
    ? 'wait'
    : sentAt
      ? 'live'
      : result === 'denied'
        ? 'warn'
        : granted
          ? 'done'
          : 'idle';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <div
          className={
            granted ? 'notification-preview' : 'notification-preview notification-preview--muted'
          }
        >
          <p className="notification-preview__app">
            <span>@permissionjs</span>
            <span>now</span>
          </p>
          <p className="notification-preview__title">Bench check</p>
          <p className="notification-preview__body">
            A test notification from the capability bench.
          </p>
        </div>

        <div className="controls">
          <ActionButton
            onClick={request}
            disabled={busy || granted || !canAttempt(permission.status)}
          >
            {granted ? 'Permission granted' : 'Request permission'}
          </ActionButton>
          <ActionButton variant="secondary" onClick={send} disabled={!granted || busy}>
            Send test notification
          </ActionButton>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
