import { PermissionError } from './errors';
import { canResetPermission, resetPermission } from './reset';
import { getRuntimeContext, type RuntimeContext } from './runtime';
import type {
  Capability,
  CapabilityHandleMap,
  CapabilityStatus,
  PermissionReason,
  PermissionState,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from './types';

function isSecureContext(context: RuntimeContext): boolean {
  if (context === 'none') {
    return false;
  }

  return (globalThis as typeof globalThis & { isSecureContext?: boolean }).isSecureContext ?? false;
}

// Only an explicit Permissions Policy denial counts as blocked.
function isBlockedByPermissionsPolicy(capability: Capability): boolean {
  if (capability === 'notifications' || typeof document === 'undefined') {
    return false;
  }

  const policyDocument = document as Document & {
    permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  };
  const policy = policyDocument.permissionsPolicy ?? policyDocument.featurePolicy;

  if (typeof policy?.allowsFeature !== 'function') {
    return false;
  }

  try {
    return policy.allowsFeature(capability) === false;
  } catch {
    return false;
  }
}

function deriveReason(
  context: RuntimeContext,
  secureContext: boolean,
  permissionsPolicyBlocked: boolean,
  supported: boolean,
  windowOnly: boolean,
  state: PermissionState | null,
): PermissionReason {
  if (context === 'none') {
    return 'unsupported';
  }

  if (!supported) {
    return context === 'worker' && windowOnly ? 'window-required' : 'unsupported';
  }

  if (!secureContext) {
    return 'insecure-context';
  }

  if (permissionsPolicyBlocked) {
    return 'permissions-policy-blocked';
  }

  if (state === 'granted' || state === 'prompt' || state === 'denied') {
    return state;
  }

  return 'unknown';
}

interface WatchState<TCapability extends Capability> {
  listener: PermissionWatcher<TCapability>;
  lastStatus?: CapabilityStatus<TCapability>;
  requestId: number;
}

function isSameStatus(a: CapabilityStatus, b: CapabilityStatus): boolean {
  return (
    a.capability === b.capability &&
    a.reason === b.reason &&
    a.state === b.state &&
    a.available === b.available &&
    a.context === b.context
  );
}

function reportListenerError(error: unknown): void {
  const reportError = (globalThis as { reportError?: (value: unknown) => void }).reportError;
  if (typeof reportError === 'function') {
    reportError(error);
    return;
  }
  console.error(error);
}

export abstract class CapabilityAccess<TCapability extends Capability> {
  abstract readonly capability: TCapability;

  protected readonly windowOnly: boolean = true;

  protected abstract isSupported(): boolean;

  protected abstract createHandle(): CapabilityHandleMap[TCapability];

  protected get permissionName(): string {
    return this.capability;
  }

  protected async queryPermissionStatus(): Promise<PermissionStatus | undefined> {
    if (typeof navigator === 'undefined') {
      return undefined;
    }

    const permissions = navigator.permissions;
    if (typeof permissions?.query !== 'function') {
      return undefined;
    }

    try {
      return await permissions.query({ name: this.permissionName } as PermissionDescriptor);
    } catch {
      return undefined;
    }
  }

  protected async readState(): Promise<PermissionState | null> {
    const status = await this.queryPermissionStatus();
    const value = status?.state;
    return value === 'granted' || value === 'denied' || value === 'prompt' ? value : null;
  }

  async query(): Promise<CapabilityStatus<TCapability>> {
    const context = getRuntimeContext();
    const secureContext = isSecureContext(context);
    const permissionsPolicyBlocked = isBlockedByPermissionsPolicy(this.capability);

    let supported = false;
    let state: PermissionState | null = null;

    if (context !== 'none') {
      try {
        supported = this.isSupported();
      } catch {
        supported = false;
      }

      try {
        state = await this.readState();
      } catch {
        state = null;
      }
    }

    const reason = deriveReason(
      context,
      secureContext,
      permissionsPolicyBlocked,
      supported,
      this.windowOnly,
      state,
    );

    return {
      capability: this.capability,
      reason,
      state,
      available: reason === 'granted' || reason === 'prompt' || reason === 'unknown',
      context,
    };
  }

  watch(listener: PermissionWatcher<TCapability>): WatchHandle {
    const controller = new AbortController();
    const state: WatchState<TCapability> = { listener, requestId: 0 };

    void this.startWatching(controller.signal, state);

    return {
      stop() {
        controller.abort();
      },
    };
  }

  private async startWatching(signal: AbortSignal, state: WatchState<TCapability>): Promise<void> {
    if (typeof document !== 'undefined') {
      document.addEventListener(
        'visibilitychange',
        () => {
          if (document.visibilityState === 'visible') {
            void this.notify(signal, state);
          }
        },
        { signal },
      );
    }

    try {
      const permission = await this.queryPermissionStatus();
      if (signal.aborted) {
        return;
      }

      if (typeof permission?.addEventListener === 'function') {
        permission.addEventListener(
          'change',
          () => {
            void this.notify(signal, state);
          },
          { signal },
        );
      }
    } catch {
      // No PermissionStatus event source; visibility fallback still applies.
    }

    if (!signal.aborted) {
      await this.notify(signal, state);
    }
  }

  private async notify(signal: AbortSignal, state: WatchState<TCapability>): Promise<void> {
    if (signal.aborted) {
      return;
    }

    const requestId = ++state.requestId;
    const status = await this.query();

    if (signal.aborted || requestId !== state.requestId) {
      return;
    }
    if (state.lastStatus && isSameStatus(state.lastStatus, status)) {
      return;
    }

    state.lastStatus = status;

    try {
      state.listener(status);
    } catch (error) {
      reportListenerError(error);
    }
  }

  async isAvailable(): Promise<boolean> {
    return (await this.query()).available;
  }

  async acquire(): Promise<CapabilityHandleMap[TCapability]> {
    const status = await this.query();

    if (!status.available) {
      throw new PermissionError({
        capability: this.capability,
        reason: status.reason,
        state: status.state,
      });
    }

    return this.createHandle();
  }

  canReset(): boolean {
    return canResetPermission();
  }

  reset(): Promise<ResetResult<TCapability>> {
    return resetPermission(this.capability, () => this.query());
  }
}
