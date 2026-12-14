import type { PermissionResult } from '../src/index';
import { PermissionsProvider, usePermission, usePermissionsClient } from '../src/index';

/**
 * Compile-only fixture for the React package's public surface.
 */
export function assertReactSurface(result: PermissionResult): void {
  const exportedValues = [PermissionsProvider, usePermission, usePermissionsClient];

  void exportedValues;
  void result;
}
