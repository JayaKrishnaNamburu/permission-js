import type { BrowserInfo } from './browser';
import { getBrowserInfo } from './browser';
import { CameraAccess } from './capabilities/camera';
import { ClipboardAccess } from './capabilities/clipboard';
import { GeolocationAccess } from './capabilities/geolocation';
import { MicrophoneAccess } from './capabilities/microphone';
import { NotificationsAccess } from './capabilities/notifications';
import { CAPABILITIES } from './constants';
import { ADVICE, createDiagnostic, getDiagnosticBase } from './diagnostics';
import { canResetPermission, resetPermission } from './reset';
import type {
  Capability,
  CapabilityDiagnostic,
  PermissionSnapshot,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from './types';
import { watchPermission } from './watch';

/**
 * Framework-independent entry point for browser capability access and diagnostics.
 *
 * Create one client per app and reuse it. Construction is SSR-safe. `inspect()`
 * and `snapshot()` never prompt; acquisition methods do.
 *
 * Accessor classes are also exported from this entry. Import them from their
 * subpaths (for example `@permissionjs/core/camera`) when you want a minimal
 * bundle without the client.
 *
 * @example
 * ```ts
 * import { PermissionClient, PermissionError } from '@permissionjs/core';
 *
 * const permissions = new PermissionClient();
 * const diagnostic = await permissions.inspect('camera');
 * const video = document.querySelector('video');
 *
 * const blocked =
 *   !diagnostic.supported ||
 *   !diagnostic.secureContext ||
 *   diagnostic.policy.allowed === false ||
 *   diagnostic.state === 'denied';
 *
 * if (!blocked) {
 *   // Call acquire from a click handler, never on mount.
 *   try {
 *     const session = await permissions.camera.acquire({ video: true });
 *     if (video) video.srcObject = session.stream;
 *   } catch (error) {
 *     if (error instanceof PermissionError) {
 *       console.log(error.name, error.code, error.advice);
 *     }
 *   }
 * }
 * ```
 */
export class PermissionClient {
  readonly camera: CameraAccess;
  readonly microphone: MicrophoneAccess;
  readonly geolocation: GeolocationAccess;
  readonly notifications: NotificationsAccess;
  readonly clipboard: ClipboardAccess;

  constructor() {
    this.camera = new CameraAccess();
    this.microphone = new MicrophoneAccess();
    this.geolocation = new GeolocationAccess();
    this.notifications = new NotificationsAccess();
    this.clipboard = new ClipboardAccess();
  }

  /**
   * Returns structured browser and OS facts, or `null` during SSR.
   *
   * The result is cached after the first call. Use it when UI or diagnostics
   * need to branch on the engine (`isWebKit`, `isChromium`) rather than the
   * raw user agent.
   */
  getBrowserInfo(): BrowserInfo | null {
    return getBrowserInfo();
  }

  /**
   * Inspects one capability without prompting.
   *
   * Never rejects: an unexpected failure resolves to a diagnostic with
   * `state: null`. Call this before acquisition to decide what the UI shows.
   */
  async inspect(capability: Capability): Promise<CapabilityDiagnostic> {
    try {
      switch (capability) {
        case 'camera':
          return await this.camera.inspect();
        case 'microphone':
          return await this.microphone.inspect();
        case 'geolocation':
          return await this.geolocation.inspect();
        case 'notifications':
          return await this.notifications.inspect();
        case 'clipboard-read':
        case 'clipboard-write':
          return await this.clipboard.inspect(capability);
        default:
          return this.unsupportedDiagnostic(capability);
      }
    } catch {
      return this.unknownDiagnostic(capability);
    }
  }

  /**
   * Inspects all six capabilities in parallel without prompting.
   *
   * Use this for a status or settings panel. When you only need one capability,
   * prefer `inspect()` so the UI can render the first result sooner.
   */
  async snapshot(): Promise<PermissionSnapshot> {
    const entries = await Promise.all(
      CAPABILITIES.map(async (capability) => {
        const diagnostic = await this.inspect(capability);
        return [capability, diagnostic] as const;
      }),
    );

    return Object.fromEntries(entries) as PermissionSnapshot;
  }

  /**
   * Whether this browser still exposes the non-standard
   * `navigator.permissions.revoke()`.
   *
   * Usually `false`. Do not promise users a reset control when this returns
   * false; direct them to browser site settings instead.
   */
  canReset(): boolean {
    return canResetPermission();
  }

  /**
   * Best-effort reset of one permission.
   *
   * `reset: false` is a normal result, not an error: the browser may not expose
   * `permissions.revoke()`, or the permission may stay granted. Show
   * `diagnostic.advice` in that case.
   */
  reset(capability: Capability): Promise<ResetResult> {
    switch (capability) {
      case 'camera':
        return this.camera.reset();
      case 'microphone':
        return this.microphone.reset();
      case 'geolocation':
        return this.geolocation.reset();
      case 'notifications':
        return this.notifications.reset();
      case 'clipboard-read':
      case 'clipboard-write':
        return this.clipboard.reset(capability);
      default:
        return resetPermission(capability, () => this.inspect(capability));
    }
  }

  /**
   * Subscribes to diagnostic changes for one capability.
   *
   * Emits immediately after setup and again when the browser reports a change
   * or the page becomes visible. Call `stop()` on unmount. `handle.source` is
   * `'none'` until setup confirms which mechanism is available; `reliable` is
   * false when only visibility changes can be observed.
   */
  watch(capability: Capability, listener: PermissionWatcher): WatchHandle {
    switch (capability) {
      case 'camera':
        return this.camera.watch(listener);
      case 'microphone':
        return this.microphone.watch(listener);
      case 'geolocation':
        return this.geolocation.watch(listener);
      case 'notifications':
        return this.notifications.watch(listener);
      case 'clipboard-read':
      case 'clipboard-write':
        return this.clipboard.watch(capability, listener);
      default:
        return watchPermission(capability, () => this.inspect(capability), listener);
    }
  }

  private unsupportedDiagnostic(capability: Capability): CapabilityDiagnostic {
    return createDiagnostic(getDiagnosticBase(capability), {
      supported: false,
      advice: [ADVICE.unsupported],
    });
  }

  private unknownDiagnostic(capability: Capability): CapabilityDiagnostic {
    return createDiagnostic(getDiagnosticBase(capability), {
      state: null,
      advice: [],
    });
  }
}

export type { BrowserInfo, BrowserName, BrowserOS } from './browser';
export { getBrowserInfo } from './browser';
export { CameraAccess } from './capabilities/camera';
export { ClipboardAccess } from './capabilities/clipboard';
export { GeolocationAccess } from './capabilities/geolocation';
export { CaptureSession } from './capabilities/media';
export { MicrophoneAccess } from './capabilities/microphone';
export { NotificationsAccess } from './capabilities/notifications';
export { CAPABILITIES, isCapability, PERMISSION_STATES } from './constants';
export { ADVICE } from './diagnostics';
export { PermissionError } from './errors';
export type {
  Advice,
  CameraOptions,
  Capability,
  CapabilityDiagnostic,
  ClipboardOperation,
  GeolocationOptions,
  MicrophoneOptions,
  NotificationPermissionResult,
  PermissionErrorName,
  PermissionErrorOptions,
  PermissionSnapshot,
  PermissionState,
  PermissionWatcher,
  PolicyDiagnostic,
  ResetResult,
  WatchHandle,
} from './types';
