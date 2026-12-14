import { getPermissionStatus, isWebKit } from './environment';
import type { Capability, CapabilityDiagnostic, PermissionWatcher, WatchHandle } from './types';

export function watchPermission(
  capability: Capability,
  inspect: () => Promise<CapabilityDiagnostic>,
  listener: PermissionWatcher,
): WatchHandle {
  let stopped = false;
  let status: PermissionStatus | undefined;
  let reliable = false;
  // Accurate only after setup confirms which mechanism is available.
  let source: WatchHandle['source'] = 'none';

  const emit = async () => {
    if (stopped) {
      return;
    }
    const diagnostic = await inspect();
    if (!stopped) {
      listener(diagnostic);
    }
  };

  const onChange = () => {
    emit();
  };

  const onVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      emit();
    }
  };

  const setup = async (): Promise<void> => {
    const result = await setupWatch(capability, onChange);
    status = result.status;
    reliable = result.reliable;
    source = result.source;

    if (stopped) {
      if (status && typeof status.removeEventListener === 'function') {
        status.removeEventListener('change', onChange);
      }
      return;
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    await emit();
  };

  setup();

  return {
    get reliable() {
      return reliable;
    },
    get source() {
      return source;
    },
    stop() {
      stopped = true;
      if (status && typeof status.removeEventListener === 'function') {
        status.removeEventListener('change', onChange);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
  };
}

async function setupWatch(
  capability: Capability,
  onChange: () => void,
): Promise<{
  status: PermissionStatus | undefined;
  reliable: boolean;
  source: WatchHandle['source'];
}> {
  try {
    const status = await getPermissionStatus(capability);

    if (!status || typeof status.addEventListener !== 'function') {
      return { status, reliable: false, source: 'none' };
    }

    status.addEventListener('change', onChange);

    if (isWebKit()) {
      return { status, reliable: false, source: 'visibility' };
    }

    return { status, reliable: true, source: 'permissions-api' };
  } catch {
    return { status: undefined, reliable: false, source: 'none' };
  }
}
