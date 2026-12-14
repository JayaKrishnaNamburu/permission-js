import { ADVICE, uniqueAdvice } from './diagnostics';
import type { Capability, CapabilityDiagnostic, ResetResult } from './types';

type PermissionsWithRevoke = Permissions & {
  revoke?: (descriptor: PermissionDescriptor) => Promise<PermissionStatus>;
};

function getPermissions(): PermissionsWithRevoke | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return navigator.permissions as PermissionsWithRevoke | undefined;
}

export function canResetPermission(): boolean {
  const permissions = getPermissions();
  return typeof permissions?.revoke === 'function';
}

export async function resetPermission(
  capability: Capability,
  inspect: () => Promise<CapabilityDiagnostic>,
): Promise<ResetResult> {
  const permissions = getPermissions();

  if (typeof permissions?.revoke !== 'function') {
    return {
      reset: false,
      diagnostic: withResetAdvice(await inspect()),
    };
  }

  try {
    const status = await permissions.revoke({ name: capability } as PermissionDescriptor);
    const diagnostic = await inspect();

    if (status.state === 'prompt') {
      return { reset: true, diagnostic };
    }

    return {
      reset: false,
      diagnostic: withResetAdvice(diagnostic),
    };
  } catch {
    return {
      reset: false,
      diagnostic: withResetAdvice(await inspect()),
    };
  }
}

function withResetAdvice(diagnostic: CapabilityDiagnostic): CapabilityDiagnostic {
  return {
    ...diagnostic,
    advice: uniqueAdvice(diagnostic.advice, [ADVICE.reset]),
  };
}
