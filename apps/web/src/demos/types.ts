import type { PermissionResult } from '@permissionjs/react';
import type { CapabilitySpec } from '../lib/capabilities';

export interface DemoProps {
  spec: CapabilitySpec;
  permission: PermissionResult;
}
