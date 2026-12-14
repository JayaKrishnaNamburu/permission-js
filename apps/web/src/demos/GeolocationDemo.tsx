import { usePermissionsClient } from '@permissionjs/react';
import { useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import type { ActionOutput } from '../lib/output';
import { outputError, outputResult } from '../lib/output';
import { canAttempt, timeStamp } from '../lib/status';
import type { DemoProps } from './types';

function Datum({ label, value }: { label: string; value: string }) {
  return (
    <div className="datum">
      <span className="micro">{label}</span>
      <span className="datum__value">{value}</span>
    </div>
  );
}

export function GeolocationDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [position, setPosition] = useState<GeolocationPosition | null>(null);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  async function locate() {
    setBusy(true);
    setOutput(null);

    try {
      const geolocation = await client.geolocation.acquire();
      const next = await new Promise<GeolocationPosition>((resolve, reject) => {
        geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12_000,
          maximumAge: 0,
        });
      });
      setPosition(next);
      setOutput(
        outputResult('Fixed', {
          coords: {
            latitude: next.coords.latitude,
            longitude: next.coords.longitude,
            accuracy: next.coords.accuracy,
            altitude: next.coords.altitude,
            altitudeAccuracy: next.coords.altitudeAccuracy,
            heading: next.coords.heading,
            speed: next.coords.speed,
          },
          timestamp: next.timestamp,
        }),
      );
      permission.refresh();
    } catch (cause) {
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  const status = busy ? 'Requesting' : position ? 'Fixed' : 'Idle';
  const tone = busy ? 'wait' : position ? 'done' : 'idle';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <div className="datum-grid">
          <Datum label="Latitude" value={position ? position.coords.latitude.toFixed(5) : '—'} />
          <Datum label="Longitude" value={position ? position.coords.longitude.toFixed(5) : '—'} />
          <Datum
            label="Accuracy"
            value={position ? `±${Math.round(position.coords.accuracy)} m` : '—'}
          />
          <Datum label="Fix time" value={position ? timeStamp(position.timestamp) : '—'} />
        </div>

        <div className="controls">
          <ActionButton onClick={locate} disabled={busy || !canAttempt(permission.status)}>
            {position ? 'Update location' : 'Get location'}
          </ActionButton>
          <span className="controls__hint">One fix per press.</span>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
