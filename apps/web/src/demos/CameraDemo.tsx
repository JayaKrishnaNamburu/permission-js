import type { CaptureSession } from '@permissionjs/core/media';
import { usePermissionsClient } from '@permissionjs/react';
import { useEffect, useRef, useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import { canAttempt } from '../lib/diagnostics';
import type { ActionOutput } from '../lib/output';
import { createOutput, outputError, outputResult } from '../lib/output';
import type { DemoProps } from './types';

export function CameraDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionRef = useRef<CaptureSession | null>(null);
  const mountedRef = useRef(true);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  async function start() {
    setBusy(true);
    setEnded(false);
    setOutput(null);

    try {
      const session = await client.camera.acquire({ video: true });

      if (!mountedRef.current) {
        session.stop();
        return;
      }

      sessionRef.current = session;
      if (videoRef.current) {
        videoRef.current.srcObject = session.stream;
        videoRef.current.play().catch(() => undefined);
      }

      session.onEnded(() => {
        sessionRef.current = null;
        setActive(false);
        setEnded(true);
        setOutput(
          createOutput('Ended', 'cancelled', {
            ok: false,
            error: { name: 'StreamEnded', message: 'The browser ended the media stream.' },
          }),
        );
      });

      setActive(true);
      setOutput(
        outputResult('Live', {
          active: true,
          tracks: session.stream.getTracks().map((track) => ({
            kind: track.kind,
            label: track.label,
            readyState: track.readyState,
            enabled: track.enabled,
          })),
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

  function stop() {
    sessionRef.current?.stop();
    sessionRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
    setOutput(
      createOutput('Stopped', 'neutral', {
        ok: true,
        result: { active: false },
      }),
    );
    permission.refresh();
  }

  const status = busy ? 'Requesting' : active ? 'Live' : ended ? 'Ended' : 'Idle';
  const tone = busy ? 'wait' : active ? 'live' : ended ? 'warn' : 'idle';

  return (
    <CapabilityBand spec={spec} permission={permission}>
      <Apparatus label={spec.apparatus} status={status} tone={tone}>
        <div className={active ? 'preview preview--live' : 'preview'}>
          <video
            ref={videoRef}
            className="preview__video"
            autoPlay
            muted
            playsInline
            aria-label="Camera preview"
          />
          {active ? null : <span className="preview__empty">No stream</span>}
        </div>

        <div className="controls">
          {active ? (
            <ActionButton variant="secondary" onClick={stop}>
              Stop camera
            </ActionButton>
          ) : (
            <ActionButton onClick={start} disabled={busy || !canAttempt(permission.diagnostic)}>
              Start camera
            </ActionButton>
          )}
          <span className="controls__hint">Nothing is recorded.</span>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
