import type { Capability, CapabilityStatus } from '@permissionjs/core';
import { useCallback, useEffect, useState } from 'react';
import { usePermissionsClient } from './provider';

export interface PermissionResult<TCapability extends Capability = Capability> {
  status: CapabilityStatus<TCapability> | null;
  loading: boolean;
  refresh: () => void;
}

export function usePermission<TCapability extends Capability>(
  capability: TCapability,
): PermissionResult<TCapability> {
  const client = usePermissionsClient();
  const [status, setStatus] = useState<CapabilityStatus<TCapability> | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    client.query(capability).then((next) => {
      setStatus(next);
      setLoading(false);
    });
  }, [client, capability]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const handle = client.watch(capability, (next) => {
      if (!active) {
        return;
      }
      setStatus(next);
      setLoading(false);
    });

    return () => {
      active = false;
      handle.stop();
    };
  }, [client, capability]);

  return { status, loading, refresh };
}
