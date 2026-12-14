import { AccessGuard } from '../access';
import {
  ADVICE,
  createDiagnostic,
  diagnosticToError,
  uniqueAdvice,
  withPolicyHint,
} from '../diagnostics';
import { isIOS, isSecureContext, queryPermissionState, requireBrowser } from '../environment';
import { PermissionError } from '../errors';
import { canResetPermission, resetPermission } from '../reset';
import type {
  Advice,
  CapabilityDiagnostic,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from '../types';
import { watchPermission } from '../watch';

/**
 * Owns a media stream returned by `acquire()`.
 *
 * Stop it when the preview closes or the component unmounts. Register
 * `onEnded()` to react when the browser ends every track, for example after
 * the user revokes access or unplugs the device.
 */
export class CaptureSession {
  readonly stream: MediaStream;
  private activeState = true;
  private readonly listeners = new Set<() => void>();

  constructor(stream: MediaStream) {
    this.stream = stream;

    for (const track of stream.getTracks()) {
      track.addEventListener('ended', () => {
        if (this.stream.getTracks().every((item) => item.readyState === 'ended')) {
          this.end();
        }
      });
    }
  }

  /** False once the session was stopped or the browser ended every track. */
  get active(): boolean {
    return this.activeState;
  }

  /** Stops every track. Safe to call more than once. */
  stop(): void {
    if (!this.activeState) {
      return;
    }
    this.activeState = false;
    for (const track of this.stream.getTracks()) {
      track.stop();
    }
    this.listeners.clear();
  }

  /**
   * Registers a listener for stream end or revocation. Returns an unsubscribe
   * function. Does not fire when you call `stop()`.
   */
  onEnded(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private end(): void {
    if (!this.activeState) {
      return;
    }
    this.activeState = false;
    for (const listener of this.listeners) {
      listener();
    }
    this.listeners.clear();
  }
}

/**
 * Shared implementation for camera and microphone access.
 *
 * Use {@link CameraAccess} or {@link MicrophoneAccess} directly;
 * `MediaAccess` is public for subclassing and for type references.
 */
export class MediaAccess<TOptions> extends AccessGuard {
  constructor(
    readonly capability: 'camera' | 'microphone',
    private readonly toConstraints: (options?: TOptions) => MediaStreamConstraints,
  ) {
    super();
  }

  /**
   * Reports camera or microphone facts without prompting.
   *
   * Covers unsupported APIs, insecure contexts, Permissions Policy, denial,
   * missing devices, and browsers that cannot report a state.
   */
  async inspect(): Promise<CapabilityDiagnostic> {
    const { base, blocked } = this.environment(this.capability);
    if (blocked) {
      return blocked;
    }

    const mediaDevices = navigator.mediaDevices;
    if (!mediaDevices?.getUserMedia) {
      return createDiagnostic(base, {
        supported: false,
        advice: [ADVICE.unsupported],
      });
    }

    const requiresGesture = isIOS();
    const query = await queryPermissionState(this.capability);

    if (query.queryable && query.state === 'denied') {
      return createDiagnostic(base, {
        state: 'denied',
        queryable: true,
        advice: withPolicyHint(base, [ADVICE.settings]),
      });
    }

    const deviceAvailable = await this.hasDevice();
    if (deviceAvailable === false) {
      return createDiagnostic(base, {
        state: query.state,
        queryable: query.queryable,
        advice: [ADVICE.device],
      });
    }

    if (query.queryable && query.state === 'granted') {
      return createDiagnostic(base, {
        state: 'granted',
        queryable: true,
        advice: [],
      });
    }

    if (query.queryable && query.state === 'prompt') {
      return createDiagnostic(base, {
        state: 'prompt',
        queryable: true,
        canRequest: true,
        advice: requiresGesture ? [ADVICE.gesture] : [],
      });
    }

    return createDiagnostic(base, {
      canRequest: true,
      advice: uniqueAdvice([ADVICE.notQueryable], requiresGesture ? [ADVICE.gesture] : undefined),
    });
  }

  /**
   * Observes this capability and emits immediately. Stop the returned handle
   * on unmount.
   */
  watch(listener: PermissionWatcher): WatchHandle {
    return watchPermission(this.capability, () => this.inspect(), listener);
  }

  /** Whether this browser exposes `navigator.permissions.revoke()`. */
  canReset(): boolean {
    return canResetPermission();
  }

  /**
   * Best-effort reset for this capability. `reset: false` is a normal result;
   * show `diagnostic.advice`.
   */
  reset(): Promise<ResetResult> {
    return resetPermission(this.capability, () => this.inspect());
  }

  /**
   * Requests a media stream for the camera or microphone.
   *
   * Call from a click or tap handler, never on mount. The returned session owns
   * the tracks: call `session.stop()` when the preview closes, and use
   * `session.onEnded()` to react to revocation or unplugging.
   *
   * @throws {PermissionError} with a platform `name` and actionable `advice`.
   */
  async acquire(options?: TOptions): Promise<CaptureSession> {
    requireBrowser(this.capability);
    const diagnostic = await this.inspect();

    if (this.unavailable(diagnostic)) {
      throw diagnosticToError(diagnostic, `Unable to access ${this.capability}.`);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia(this.toConstraints(options));
      return new CaptureSession(stream);
    } catch (error) {
      throw await this.normalizeMediaError(error, diagnostic.advice);
    }
  }

  private async hasDevice(): Promise<boolean | undefined> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return undefined;
    }

    const kind: MediaDeviceKind = this.capability === 'camera' ? 'videoinput' : 'audioinput';

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (devices.length === 0) {
        return undefined;
      }
      return devices.some((device) => device.kind === kind);
    } catch {
      return undefined;
    }
  }

  private async normalizeMediaError(
    error: unknown,
    advice: readonly Advice[],
  ): Promise<PermissionError> {
    const name =
      error instanceof DOMException ? error.name : (error as { name?: string } | undefined)?.name;
    const after = await queryPermissionState(this.capability);

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      if (after.queryable && after.state === 'prompt') {
        return new PermissionError(`The ${this.capability} prompt was dismissed.`, {
          name: 'NotAllowedError',
          capability: this.capability,
          advice: [ADVICE.dismissed, ADVICE.gesture],
          cause: error,
        });
      }

      return new PermissionError(`${this.capability} access was denied.`, {
        name: 'NotAllowedError',
        capability: this.capability,
        advice: [ADVICE.settings],
        cause: error,
      });
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return new PermissionError(`No ${this.capability} device was found.`, {
        name: 'NotFoundError',
        capability: this.capability,
        advice: [ADVICE.device],
        cause: error,
      });
    }

    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return new PermissionError(`The ${this.capability} device is busy.`, {
        name: 'NotReadableError',
        capability: this.capability,
        advice: [ADVICE.busy],
        cause: error,
      });
    }

    if (
      name === 'OverconstrainedError' ||
      name === 'ConstraintNotSatisfiedError' ||
      name === 'TypeError'
    ) {
      return new PermissionError(`The ${this.capability} constraints could not be satisfied.`, {
        name: 'OverconstrainedError',
        capability: this.capability,
        advice,
        cause: error,
      });
    }

    if (name === 'SecurityError') {
      if (!isSecureContext()) {
        return new PermissionError(`${this.capability} requires a secure context.`, {
          name: 'SecurityError',
          capability: this.capability,
          advice: [ADVICE.https],
          cause: error,
        });
      }

      return new PermissionError(`${this.capability} is blocked by the page policy.`, {
        name: 'SecurityError',
        capability: this.capability,
        advice: [ADVICE.policy],
        cause: error,
      });
    }

    if (name === 'AbortError') {
      return new PermissionError(`The ${this.capability} request was aborted.`, {
        name: 'AbortError',
        capability: this.capability,
        advice,
        cause: error,
      });
    }

    if (name === 'NotSupportedError') {
      return new PermissionError(`This browser does not support ${this.capability}.`, {
        name: 'NotSupportedError',
        capability: this.capability,
        advice: [ADVICE.unsupported],
        cause: error,
      });
    }

    return new PermissionError(`Unable to access ${this.capability}.`, {
      name: 'UnknownError',
      capability: this.capability,
      advice,
      cause: error,
    });
  }
}
