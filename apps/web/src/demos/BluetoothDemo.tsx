import { usePermissionsClient } from '@permissionjs/react';
import { useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import type { ActionOutput } from '../lib/output';
import { outputError, outputResult } from '../lib/output';
import { canAttempt } from '../lib/status';
import type { DemoProps } from './types';

interface DeviceSummary {
  id: string;
  name: string | null;
}

export function BluetoothDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [device, setDevice] = useState<DeviceSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  async function requestDevice() {
    setBusy(true);
    setOutput(null);

    try {
      const bluetooth = await client.bluetooth.acquire();
      const selected = await bluetooth.requestDevice({ acceptAllDevices: true });
      const summary: DeviceSummary = {
        id: selected.id,
        name: selected.name ?? null,
      };
      setDevice(summary);
      setOutput(outputResult('Selected', summary));
      permission.refresh();
    } catch (cause) {
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  const status = busy ? 'Choosing' : device ? 'Selected' : 'Idle';
  const tone = busy ? 'wait' : device ? 'done' : 'idle';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <div className="datum-grid">
          <div className="datum">
            <span className="micro">Device name</span>
            <span className="datum__value">{device?.name ?? '—'}</span>
          </div>
          <div className="datum">
            <span className="micro">Device ID</span>
            <span className="datum__value">{device?.id ?? '—'}</span>
          </div>
        </div>
        <p className="controls__hint">
          Web Bluetooth requires a secure context, user gesture, and a supporting browser.
        </p>
        <p className="controls__hint">
          To test it, enable the Web Bluetooth API flag in your browser (Brave:
          brave://flags/#brave-web-bluetooth-api).
        </p>

        <div className="controls">
          <ActionButton onClick={requestDevice} disabled={busy || !canAttempt(permission.status)}>
            {device ? 'Choose another device' : 'Choose device'}
          </ActionButton>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
