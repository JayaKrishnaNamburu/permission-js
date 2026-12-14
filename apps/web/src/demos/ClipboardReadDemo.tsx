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

export function ClipboardReadDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const [text, setText] = useState<string | null>(null);
  const [readAt, setReadAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionOutput, setActionOutput] = useState<ActionOutput | null>(null);

  async function read() {
    setBusy(true);
    setActionOutput(null);

    try {
      const clipboard = await client.clipboard.read.acquire();
      const next = await clipboard.readText();
      const clipped = next.length > 600 ? `${next.slice(0, 600)}…` : next;
      setText(next);
      setReadAt(timeStamp());
      setActionOutput(
        outputResult('Read', {
          text: clipped,
          length: next.length,
          truncated: next.length > 600,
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

  const status = busy ? 'Reading' : readAt ? 'Read' : 'Idle';
  const tone = busy ? 'wait' : readAt ? 'done' : 'idle';
  const preview =
    text === null ? 'Nothing read yet.' : text.length === 0 ? 'The clipboard is empty.' : text;

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <pre
          className={text === null ? 'clipboard-value clipboard-value--empty' : 'clipboard-value'}
        >
          {preview}
        </pre>
        <div className="controls">
          <ActionButton onClick={read} disabled={busy || !canAttempt(permission.status)}>
            Read clipboard
          </ActionButton>
          <span className="controls__hint">
            {readAt ? `${text?.length ?? 0} characters at ${readAt}` : 'Read only when you press.'}
          </span>
        </div>

        <OutputPanel output={actionOutput} />
      </Apparatus>
    </CapabilityBand>
  );
}
