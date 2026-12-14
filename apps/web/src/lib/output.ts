import { PermissionError } from '@permissionjs/core';
import { timeStamp } from './status';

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

interface GeolocationErrorLike {
  code: number;
  message: string;
}

function getGeolocationError(error: unknown): GeolocationErrorLike | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const candidate = error as { code?: unknown; message?: unknown; PERMISSION_DENIED?: unknown };
  if (typeof candidate.code !== 'number' || typeof candidate.message !== 'string') {
    return null;
  }
  if (candidate.code < 1 || candidate.code > 3) {
    return null;
  }
  if (error instanceof Error && !('PERMISSION_DENIED' in candidate)) {
    return null;
  }

  return { code: candidate.code, message: candidate.message };
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof PermissionError) {
    return {
      name: error.name,
      capability: error.capability,
      reason: error.reason,
      state: error.state,
      message: error.message,
    };
  }

  const geolocationError = getGeolocationError(error);
  if (geolocationError) {
    return {
      name: 'GeolocationPositionError',
      code: geolocationError.code,
      reason:
        geolocationError.code === 1
          ? 'PERMISSION_DENIED'
          : geolocationError.code === 2
            ? 'POSITION_UNAVAILABLE'
            : 'TIMEOUT',
      message: geolocationError.message,
    };
  }

  if (error instanceof Error) {
    const serialized: Record<string, unknown> = {
      name: error.name,
      message: error.message,
    };
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'number' && code !== 0) {
      serialized.code = code;
    }
    return serialized;
  }

  return { message: String(error) };
}

export function outputError(error: unknown): ActionOutput {
  const permissionError = error instanceof PermissionError ? error : null;
  const geolocationError = getGeolocationError(error);
  const errorName = error instanceof Error ? error.name : null;
  const denied =
    permissionError?.reason === 'denied' ||
    errorName === 'NotAllowedError' ||
    geolocationError?.code === 1;
  const blocked =
    permissionError?.reason === 'insecure-context' ||
    permissionError?.reason === 'permissions-policy-blocked' ||
    permissionError?.reason === 'unsupported' ||
    permissionError?.reason === 'window-required';
  const timedOut = geolocationError?.code === 3;
  const cancelled = permissionError?.reason === 'prompt' || errorName === 'AbortError';

  const status = cancelled
    ? 'Cancelled'
    : denied
      ? 'Denied'
      : blocked
        ? 'Blocked'
        : timedOut
          ? 'Timed out'
          : 'Error';
  const tone: OutputTone = cancelled || timedOut ? 'cancelled' : denied ? 'denied' : 'error';

  return createOutput(status, tone, { ok: false, error: serializeError(error) });
}

export function outputResult(status: string, result: unknown): ActionOutput {
  return createOutput(status, 'success', { ok: true, result });
}

export function outputNotificationResult(result: NotificationPermission): ActionOutput {
  const status = result === 'granted' ? 'Granted' : result === 'denied' ? 'Denied' : 'Cancelled';
  const tone: OutputTone =
    result === 'granted' ? 'success' : result === 'denied' ? 'denied' : 'cancelled';

  return createOutput(status, tone, {
    ok: result === 'granted',
    result,
    ...(result === 'default' ? { note: 'The permission prompt was dismissed.' } : {}),
  });
}
