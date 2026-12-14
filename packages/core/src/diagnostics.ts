import { getPolicy, hasTransientActivation, isInIframe, isSecureContext } from './browser';
import { PermissionError } from './errors';
import type {
  Advice,
  Capability,
  CapabilityDiagnostic,
  PermissionErrorName,
  PermissionState,
  PolicyDiagnostic,
} from './types';

export const ADVICE = {
  gesture: {
    id: 'use-user-gesture',
    message: 'Ask the user to click a button before requesting access.',
  },
  settings: {
    id: 'check-browser-settings',
    message: 'The user has blocked this. They must re-enable it in the browser site settings.',
  },
  policy: {
    id: 'check-permissions-policy',
    message:
      'The embedding page is blocking this feature. Update its Permissions-Policy header or iframe allow attribute.',
  },
  https: {
    id: 'use-https',
    message: 'This capability requires a secure context (HTTPS or localhost).',
  },
  install: {
    id: 'install-pwa',
    message: 'On iOS, notifications require the site to be installed to the Home Screen.',
  },
  device: {
    id: 'connect-device',
    message: 'No matching device was found. Connect a camera or microphone and try again.',
  },
  notQueryable: {
    id: 'not-queryable',
    message:
      'This browser cannot report the permission state before a request. Request the capability directly from a user gesture.',
  },
  unsupported: {
    id: 'unsupported',
    message: 'This browser does not support this capability.',
  },
  busy: {
    id: 'device-busy',
    message: 'The device is in use by another application. Close it and try again.',
  },
  dismissed: {
    id: 'request-dismissed',
    message: 'The request was dismissed. Try again from a click and choose Allow.',
  },
  reset: {
    id: 'reset-in-browser-settings',
    message:
      'Browsers do not let sites reset permissions. Open the site controls (lock icon) in your browser, reset this permission, then try again.',
  },
} satisfies Record<string, Advice>;

export function uniqueAdvice(...groups: Array<readonly Advice[] | undefined>): Advice[] {
  const result: Advice[] = [];
  const seen = new Set<string>();

  for (const group of groups) {
    if (!group) {
      continue;
    }
    for (const item of group) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      result.push(item);
    }
  }

  return result;
}

/**
 * Facts every capability inherits from the current document. None of these
 * values are inferred from a permission prompt.
 */
export interface DiagnosticBase {
  capability: Capability;
  secureContext: boolean;
  inIframe: boolean;
  userActivation: boolean;
  policy: PolicyDiagnostic;
}

/**
 * Facts read directly from the platform plus the browser-reported permission
 * state. Everything else (advice, `canRequest`) is derived.
 */
export interface DiagnosticInput {
  supported?: boolean;
  state?: PermissionState | null;
  queryable?: boolean;
  canRequest?: boolean;
  advice?: readonly Advice[];
}

export function getDiagnosticBase(capability: Capability): DiagnosticBase {
  return {
    capability,
    secureContext: isSecureContext(),
    inIframe: isInIframe(),
    userActivation: hasTransientActivation(),
    policy: getPolicy(capability),
  };
}

export function createDiagnostic(
  base: DiagnosticBase,
  input: DiagnosticInput,
): CapabilityDiagnostic {
  return {
    capability: base.capability,
    supported: input.supported ?? true,
    state: input.state ?? null,
    queryable: input.queryable ?? false,
    secureContext: base.secureContext,
    inIframe: base.inIframe,
    userActivation: base.userActivation,
    policy: base.policy,
    canRequest: input.canRequest ?? false,
    advice: [...(input.advice ?? [])],
  };
}

export function withPolicyHint(base: DiagnosticBase, advice: readonly Advice[]): Advice[] {
  if (base.inIframe && base.policy.allowed === 'unknown') {
    return uniqueAdvice(advice, [ADVICE.policy]);
  }
  return [...advice];
}

/**
 * Maps a blocking diagnostic to the platform error name a browser would use
 * for the same failure.
 */
export function diagnosticToError(
  diagnostic: CapabilityDiagnostic,
  message: string,
  name?: PermissionErrorName,
): PermissionError {
  return new PermissionError(message, {
    name: name ?? errorNameFor(diagnostic),
    capability: diagnostic.capability,
    advice: diagnostic.advice,
  });
}

function errorNameFor(diagnostic: CapabilityDiagnostic): PermissionErrorName {
  if (!diagnostic.supported) {
    return 'NotSupportedError';
  }

  if (!diagnostic.secureContext || diagnostic.policy.allowed === false) {
    return 'SecurityError';
  }

  return 'NotAllowedError';
}
