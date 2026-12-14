import type { CapabilityStatus, PermissionState } from '@permissionjs/core';

export type ReadoutState = PermissionState | 'reading' | 'blocked' | 'unsupported' | 'unknown';

const STATE_LABELS: Record<ReadoutState, string> = {
  reading: 'Reading',
  granted: 'Granted',
  prompt: 'Prompt',
  denied: 'Denied',
  blocked: 'Blocked',
  unsupported: 'Unsupported',
  unknown: 'Unknown',
};

export function stateLabel(state: ReadoutState): string {
  return STATE_LABELS[state];
}

export function readoutState(status: CapabilityStatus | null, loading: boolean): ReadoutState {
  if (loading) {
    return 'reading';
  }
  if (!status) {
    return 'unknown';
  }

  switch (status.reason) {
    case 'granted':
    case 'prompt':
    case 'denied':
      return status.reason;
    case 'insecure-context':
    case 'permissions-policy-blocked':
      return 'blocked';
    case 'unsupported':
    case 'window-required':
      return 'unsupported';
    default:
      return 'unknown';
  }
}

export function statusReason(status: CapabilityStatus | null): string {
  if (!status) {
    return 'Waiting for a status query.';
  }

  switch (status.reason) {
    case 'granted':
      return 'The browser reports this permission as granted.';
    case 'prompt':
      return 'The browser will prompt when you use this capability.';
    case 'denied':
      return 'The browser reports this permission as denied.';
    case 'unknown':
      return 'This browser does not report the permission state before a request.';
    case 'unsupported':
      return 'This browser or context does not expose the capability API.';
    case 'window-required':
      return 'This capability is only available in a window, not in a worker.';
    case 'insecure-context':
      return 'This document is not a secure context.';
    case 'permissions-policy-blocked':
      return 'Permissions Policy or the embedding document blocks this feature.';
  }
}

export function canAttempt(status: CapabilityStatus | null): boolean {
  return status?.available === true;
}

export function yesNo(value: boolean | undefined): string {
  if (value === undefined) {
    return '—';
  }
  return value ? 'yes' : 'no';
}

export function timeStamp(value: number | Date = new Date()): string {
  return value instanceof Date ? value.toLocaleTimeString() : new Date(value).toLocaleTimeString();
}
