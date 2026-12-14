import { isBrowserRuntime } from './runtime';
import type { Capability, CapabilityStatus, ResetResult } from './types';

type PermissionsWithRevoke = Permissions & {
  revoke?: (descriptor: PermissionDescriptor) => Promise<PermissionStatus>;
};

function getPermissions(): PermissionsWithRevoke | undefined {
  if (!isBrowserRuntime() || typeof navigator === 'undefined') {
    return undefined;
  }
  return navigator.permissions as PermissionsWithRevoke | undefined;
}

export function canResetPermission(): boolean {
  const permissions = getPermissions();
  return typeof permissions?.revoke === 'function';
}

export async function resetPermission<TCapability extends Capability>(
  capability: TCapability,
  query: () => Promise<CapabilityStatus<TCapability>>,
): Promise<ResetResult<TCapability>> {
  const permissions = getPermissions();

  if (typeof permissions?.revoke !== 'function') {
    return { reset: false, status: await query() };
  }

  try {
    const result = await permissions.revoke({ name: capability } as PermissionDescriptor);
    const status = await query();
    return { reset: result.state === 'prompt', status };
  } catch {
    return { reset: false, status: await query() };
  }
}
