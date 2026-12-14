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

export function ClipboardWriteDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [value, setValue] = useState('@permissionjs says hello.');
  const [copiedAt, setCopiedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionOutput, setActionOutput] = useState<ActionOutput | null>(null);

  async function copy() {
    setBusy(true);
    setActionOutput(null);

    try {
      const clipboard = await client.clipboard.write.acquire();
      await clipboard.writeText(value);
      setCopiedAt(timeStamp());
      setActionOutput(
        outputResult('Copied', {
          written: true,
          length: value.length,
        }),
      );
      permission.refresh();
    } catch (cause) {
      setActionOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  const status = busy ? 'Copying' : copiedAt ? 'Copied' : 'Idle';
  const tone = busy ? 'wait' : copiedAt ? 'done' : 'idle';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <label className="sr-only" htmlFor="clipboard-write-value">
          Text to copy
        </label>
        <input
          id="clipboard-write-value"
          className="field"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setCopiedAt(null);
            setActionOutput(null);
          }}
          spellCheck={false}
        />
        <div className="controls">
          <ActionButton
            onClick={copy}
            disabled={busy || value.length === 0 || !canAttempt(permission.status)}
          >
            Copy text
          </ActionButton>
          <span className="controls__hint">
            {copiedAt ? `${value.length} characters at ${copiedAt}` : 'One click, one write.'}
          </span>
        </div>

        <OutputPanel output={actionOutput} />
      </Apparatus>
    </CapabilityBand>
  );
}
