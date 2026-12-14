import { getBrowserInfo } from './browser';
import { PermissionError } from './errors';
import type { Capability, PermissionState, PolicyDiagnostic } from './types';

export function isSecureContext(): boolean {
  return typeof window !== 'undefined' && (window.isSecureContext ?? false);
}

export function requireBrowser(capability: Capability): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    throw new PermissionError('This environment does not support browser capabilities.', {
      name: 'NotSupportedError',
      capability,
    });
  }
}

export function isInIframe(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * True for Safari and every iOS browser. All iOS browsers use WebKit, so
 * browser-engine checks must not treat Chrome/Firefox/Edge on iOS as Chromium.
 */
export function isWebKit(): boolean {
  return getBrowserInfo()?.isWebKit ?? false;
}

export function isFirefox(): boolean {
  return getBrowserInfo()?.name === 'firefox';
}

export function isChromium(): boolean {
  return getBrowserInfo()?.isChromium ?? false;
}

export function isIOS(): boolean {
  return getBrowserInfo()?.isIOS ?? false;
}

export function isStandalone(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }

  if ((navigator as Navigator & { standalone?: boolean }).standalone === true) {
    return true;
  }

  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }

  try {
    return window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

export function hasTransientActivation(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return (
    (navigator as Navigator & { userActivation?: UserActivation }).userActivation?.isActive === true
  );
}

export function getPolicy(capability: Capability): PolicyDiagnostic {
  if (capability === 'notifications') {
    return { allowed: 'unknown', source: 'unknown' };
  }

  if (typeof document === 'undefined') {
    return { allowed: 'unknown', source: 'unknown' };
  }

  type FeaturePolicyLike = { allowsFeature?: (feature: string) => boolean };
  const policy = (document as Document & { featurePolicy?: FeaturePolicyLike }).featurePolicy;
  if (!policy?.allowsFeature) {
    return { allowed: 'unknown', source: 'unknown' };
  }

  try {
    return { allowed: policy.allowsFeature(capability), source: 'feature-policy' };
  } catch {
    return { allowed: 'unknown', source: 'unknown' };
  }
}

export interface PermissionQueryResult {
  readonly state: PermissionState | null;
  readonly queryable: boolean;
}

function isNativePermissionState(value: string): value is PermissionState {
  return value === 'granted' || value === 'denied' || value === 'prompt';
}

export async function getPermissionStatus(name: string): Promise<PermissionStatus | undefined> {
  if (typeof navigator === 'undefined') {
    return undefined;
  }

  const permissions = navigator.permissions;
  if (!permissions || typeof permissions.query !== 'function') {
    return undefined;
  }

  try {
    return await permissions.query({ name } as unknown as PermissionDescriptor);
  } catch {
    return undefined;
  }
}

export async function queryPermissionState(name: string): Promise<PermissionQueryResult> {
  const status = await getPermissionStatus(name);
  if (!status) {
    return { state: null, queryable: false };
  }

  if (isNativePermissionState(status.state)) {
    return { state: status.state, queryable: true };
  }

  return { state: null, queryable: true };
}
