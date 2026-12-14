import { usePermissionsClient } from '@permissionjs/react';
import { useEffect, useRef, useState } from 'react';
import { ActionButton } from '../components/ActionButton';
import { Apparatus } from '../components/Apparatus';
import { CapabilityBand } from '../components/CapabilityBand';
import { OutputPanel } from '../components/OutputPanel';
import type { ActionOutput } from '../lib/output';
import { createOutput, outputError, outputResult } from '../lib/output';
import { canAttempt } from '../lib/status';
import type { DemoProps } from './types';

export function MicrophoneDemo({ spec, permission }: DemoProps) {
  const client = usePermissionsClient();
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef(0);
  const meterRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const [output, setOutput] = useState<ActionOutput | null>(null);

  function setLevel(level: number) {
    meterRef.current?.style.setProperty('--level', String(Math.min(1, Math.max(0, level))));
  }

  function release() {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
    setLevel(0);
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    streamRef.current = null;
    const context = contextRef.current;
    contextRef.current = null;
    if (context) {
      context.close().catch(() => undefined);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });
      streamRef.current = null;
      contextRef.current?.close().catch(() => undefined);
      contextRef.current = null;
    };
  }, []);

  async function start() {
    setBusy(true);
    setEnded(false);
    setOutput(null);

    const context = new AudioContext();

    try {
      await context.resume();
      const microphone = await client.microphone.acquire();
      const stream = await microphone.getUserMedia({ audio: true });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
        context.close().catch(() => undefined);
        return;
      }

      streamRef.current = stream;
      contextRef.current = context;

      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.75;
      context.createMediaStreamSource(stream).connect(analyser);

      const samples = new Float32Array(analyser.fftSize);

      const tick = () => {
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          sum += sample * sample;
        }
        const rms = Math.sqrt(sum / samples.length);
        const decibels = 20 * Math.log10(Math.max(rms, 1e-7));
        setLevel((decibels + 60) / 60);
        frameRef.current = requestAnimationFrame(tick);
      };

      stream.getTracks().forEach((track) => {
        track.addEventListener('ended', () => {
          if (stream.getTracks().every((item) => item.readyState === 'ended')) {
            release();
            setActive(false);
            setEnded(true);
            setOutput(
              createOutput('Ended', 'cancelled', {
                ok: false,
                error: { name: 'StreamEnded', message: 'The browser ended the media stream.' },
              }),
            );
          }
        });
      });

      setActive(true);
      setOutput(
        outputResult('Live', {
          active: true,
          tracks: stream.getTracks().map((track) => ({
            kind: track.kind,
            label: track.label,
            readyState: track.readyState,
            enabled: track.enabled,
          })),
        }),
      );
      tick();
      permission.refresh();
    } catch (cause) {
      context.close().catch(() => undefined);
      setOutput(outputError(cause));
      permission.refresh();
    } finally {
      setBusy(false);
    }
  }

  function stop() {
    release();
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
        <div className="meter" aria-hidden="true">
          <div className="meter__fill" ref={meterRef} />
        </div>
        <div className="meter__caption">
          <span className="micro">Input</span>
          <span className="meter__state">{active ? 'Live' : 'Off'}</span>
        </div>

        <div className="controls">
          {active ? (
            <ActionButton variant="secondary" onClick={stop}>
              Stop microphone
            </ActionButton>
          ) : (
            <ActionButton onClick={start} disabled={busy || !canAttempt(permission.status)}>
              Start microphone
            </ActionButton>
          )}
          <span className="controls__hint">Analysed on this device.</span>
        </div>

        <OutputPanel output={output} />
      </Apparatus>
    </CapabilityBand>
  );
}
