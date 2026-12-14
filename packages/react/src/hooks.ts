import type { Capability, CapabilityDiagnostic } from '@permissionjs/core';
import { useCallback, useEffect, useState } from 'react';
import { usePermissionsClient } from './provider';

/**
 * State returned by {@link usePermission}.
 *
 * Hooks observe only; they never prompt or acquire.
 */
export interface PermissionResult {
  diagnostic: CapabilityDiagnostic | null;
  loading: boolean;
  /** Re-inspects the capability while the active watch continues. */
  refresh: () => void;
}

/**
 * Observes one capability and re-renders when the browser reports a change.
 *
 * Never prompts or acquires. Render status from `diagnostic`, and call
 * an acquisition method from a click handler. `diagnostic.canRequest` is the
 * derived hint for whether a request is worth attempting.
 *
 * @example
 * ```tsx
 * import { usePermission, usePermissionsClient } from '@permissionjs/react';
 *
 * function CameraButton() {
 *   const client = usePermissionsClient();
 *   const { diagnostic, loading } = usePermission('camera');
 *
 *   if (loading) return <p>Checking camera…</p>;
 *
 *   return (
 *     <>
 *       <button
 *         type="button"
 *         disabled={
 *           !diagnostic ||
 *           !diagnostic.supported ||
 *           !diagnostic.secureContext ||
 *           diagnostic.policy.allowed === false ||
 *           diagnostic.state === 'denied'
 *         }
 *         onClick={() => client.camera.acquire({ video: true })}
 *       >
 *         Start camera
 *       </button>
 *       {diagnostic?.advice.map((item) => <p key={item.id}>{item.message}</p>)}
 *     </>
 *   );
 * }
 * ```
 */
export function usePermission(capability: Capability): PermissionResult {
  const client = usePermissionsClient();
  const [diagnostic, setDiagnostic] = useState<CapabilityDiagnostic | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    client.inspect(capability).then((next) => {
      setDiagnostic(next);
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
      setDiagnostic(next);
      setLoading(false);
    });

    return () => {
      active = false;
      handle.stop();
    };
  }, [client, capability]);

  return { diagnostic, loading, refresh };
}
