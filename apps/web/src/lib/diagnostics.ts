import {
  ADVICE,
  type CapabilityDiagnostic,
  type PermissionState,
  type PolicyDiagnostic,
} from '@permissionjs/core';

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

/**
 * The spec only defines granted, denied, and prompt. The remaining labels are
 * display states derived from platform facts.
 */
export function readoutState(
  diagnostic: CapabilityDiagnostic | null,
  loading: boolean,
): ReadoutState {
  if (loading) {
    return 'reading';
  }
  if (!diagnostic) {
    return 'unknown';
  }
  if (!diagnostic.supported) {
    return 'unsupported';
  }
  if (!diagnostic.secureContext || diagnostic.policy.allowed === false) {
    return 'blocked';
  }
  return diagnostic.state ?? 'unknown';
}

export function diagnosticReason(diagnostic: CapabilityDiagnostic | null): string {
  if (!diagnostic) {
    return 'No diagnostic.';
  }
  if (!diagnostic.supported) {
    return 'This browser does not expose the capability.';
  }
  if (!diagnostic.secureContext) {
    return 'This document is not a secure context. Serve over HTTPS or localhost.';
  }
  if (diagnostic.policy.allowed === false) {
    return 'Permissions Policy blocks this feature in this document.';
  }

  const advice = new Set(diagnostic.advice.map((item) => item.id));
  if (advice.has(ADVICE.install.id)) {
    return 'This site must be installed to the Home Screen before notifications can be requested.';
  }
  if (advice.has(ADVICE.device.id)) {
    return 'No matching camera or microphone was found.';
  }
  if (diagnostic.state === 'denied') {
    return 'The browser reports this permission as denied.';
  }
  if (!diagnostic.queryable) {
    return 'This browser does not report the permission state before a request.';
  }
  if (diagnostic.state === 'granted') {
    return 'The browser reports this permission as granted.';
  }
  if (diagnostic.state === 'prompt') {
    return diagnostic.canRequest
      ? 'The browser will prompt when you request access.'
      : 'The browser will not allow a request right now. See the advice below.';
  }
  return 'The browser did not report a permission state.';
}

export function canAttempt(diagnostic: CapabilityDiagnostic | null): boolean {
  if (!diagnostic) {
    return false;
  }
  if (!diagnostic.supported || !diagnostic.secureContext) {
    return false;
  }
  if (diagnostic.policy.allowed === false || diagnostic.state === 'denied') {
    return false;
  }
  return diagnostic.state === 'granted' || diagnostic.canRequest;
}

export function yesNo(value: boolean | undefined): string {
  if (value === undefined) {
    return '—';
  }
  return value ? 'yes' : 'no';
}

export function policyLabel(policy: PolicyDiagnostic | undefined): string {
  if (!policy) {
    return '—';
  }
  if (policy.allowed === true) {
    return 'allowed';
  }
  if (policy.allowed === false) {
    return 'blocked';
  }
  return 'unknown';
}

export function timeStamp(value: number | Date = new Date()): string {
  return value instanceof Date ? value.toLocaleTimeString() : new Date(value).toLocaleTimeString();
}
