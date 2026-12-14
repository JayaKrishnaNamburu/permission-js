import { ADVICE, PermissionError } from '@permissionjs/core';
import { timeStamp } from './diagnostics';

export type OutputTone = 'success' | 'denied' | 'cancelled' | 'error' | 'neutral';

export interface ActionOutput {
  status: string;
  tone: OutputTone;
  at: string;
  data: unknown;
}

export function createOutput(status: string, tone: OutputTone, data: unknown): ActionOutput {
  return { status, tone, at: timeStamp(), data };
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof PermissionError) {
    return {
      name: error.name,
      ...(error.code === undefined ? {} : { code: error.code }),
      capability: error.capability,
      message: error.message,
      advice: error.advice.map(({ id, message, url }) => ({
        id,
        message,
        ...(url ? { url } : {}),
      })),
    };
  }

  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }

  return { message: String(error) };
}

export function outputError(error: unknown): ActionOutput {
  const permissionError = error instanceof PermissionError ? error : null;
  const dismissed =
    permissionError?.advice.some((item) => item.id === ADVICE.dismissed.id) ?? false;
  const denied =
    !dismissed &&
    (permissionError?.name === 'NotAllowedError' ||
      (permissionError?.name === 'GeolocationPositionError' && permissionError.code === 1));

  return createOutput(
    dismissed ? 'Cancelled' : denied ? 'Denied' : 'Error',
    dismissed ? 'cancelled' : denied ? 'denied' : 'error',
    { ok: false, error: serializeError(error) },
  );
}

export function outputResult(status: string, result: unknown): ActionOutput {
  return createOutput(status, 'success', { ok: true, result });
}

export function outputNotificationResult(result: 'default' | 'granted' | 'denied'): ActionOutput {
  const status = result === 'granted' ? 'Granted' : result === 'denied' ? 'Denied' : 'Cancelled';
  const tone: OutputTone =
    result === 'granted' ? 'success' : result === 'denied' ? 'denied' : 'cancelled';

  return createOutput(status, tone, {
    ok: result === 'granted',
    result,
    ...(result === 'default' ? { note: 'The permission prompt was dismissed.' } : {}),
  });
}
