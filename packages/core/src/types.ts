import type { Capability, PermissionState } from './constants';

export type { Capability, PermissionState } from './constants';

export type ClipboardOperation = Extract<Capability, `clipboard-${string}`>;

/**
 * A recovery hint. `id` is stable for programmatic checks; `message` is written
 * for display. Prefer `advice` over parsing error messages.
 */
export interface Advice {
  id: string;
  message: string;
}

/**
 * What the document exposes about Permissions Policy for one capability.
 *
 * `allowed: 'unknown'` means the browser did not expose `featurePolicy`; it does
 * not mean the capability is blocked.
 */
export interface PolicyDiagnostic {
  allowed: boolean | 'unknown';
  source: 'feature-policy' | 'unknown';
}

/**
 * Everything the UI knows about one capability after an inspection.
 *
 * Platform facts (`supported`, `state`, `queryable`, `secureContext`,
 * `inIframe`, `userActivation`, `policy`) are read directly from the browser.
 * `canRequest` and `advice` are derived conveniences.
 *
 * @example
 * ```ts
 * const diagnostic = await permissions.inspect('camera');
 *
 * if (!diagnostic.supported) {
 *   // The API is missing; degrade.
 * } else if (!diagnostic.secureContext || diagnostic.policy.allowed === false) {
 *   // The document blocks it; show diagnostic.advice.
 * } else if (diagnostic.state === 'denied') {
 *   // Browser settings are the only fix.
 * } else {
 *   // The capability can be requested, or is already granted.
 *   // Render a button that calls acquire().
 * }
 * ```
 */
export interface CapabilityDiagnostic {
  capability: Capability;
  /** The browser exposes the API and the document is browser-like. */
  supported: boolean;
  /**
   * The state reported by the Permissions API. `prompt` means no decision yet.
   * `null` means the browser did not report a state.
   */
  state: PermissionState | null;
  /** Whether the browser can report `state` before a request. */
  queryable: boolean;
  secureContext: boolean;
  inIframe: boolean;
  /** Whether a transient user activation was active during inspection. */
  userActivation: boolean;
  policy: PolicyDiagnostic;
  /** Derived convenience: whether a request is worth attempting. */
  canRequest: boolean;
  /** Derived recovery hints, suitable for display. */
  advice: Advice[];
}

/**
 * Handle returned by `watch()`. The getters become accurate after setup.
 *
 * `source` is `'permissions-api'` for trustworthy change events, `'visibility'`
 * when only page visibility can be observed (WebKit), and `'none'` when no
 * mechanism is available. `reliable` is false unless change events work.
 */
export interface WatchHandle {
  readonly reliable: boolean;
  readonly source: 'permissions-api' | 'visibility' | 'none';
  stop(): void;
}

/** Every capability's diagnostic, keyed by capability name. */
export type PermissionSnapshot = Readonly<Record<Capability, CapabilityDiagnostic>>;

/**
 * Result of a best-effort `reset()`. `reset: false` is a normal outcome when
 * the browser does not expose `permissions.revoke()` or keeps the grant.
 */
export interface ResetResult {
  reset: boolean;
  diagnostic: CapabilityDiagnostic;
}

export type PermissionWatcher = (diagnostic: CapabilityDiagnostic) => void;

export interface CameraOptions {
  video?: boolean | MediaTrackConstraints;
}

export interface MicrophoneOptions {
  audio?: boolean | MediaTrackConstraints;
}

export interface GeolocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

export type NotificationPermissionResult = 'default' | 'granted' | 'denied';

/**
 * Platform error names used by acquisition methods.
 *
 * Geolocation failures use `GeolocationPositionError` plus the spec numeric
 * `code` (1 denied, 2 unavailable, 3 timeout). All others are DOMException
 * names. Branch on `name`; never parse the message.
 */
export type PermissionErrorName =
  | 'NotAllowedError'
  | 'NotFoundError'
  | 'NotReadableError'
  | 'OverconstrainedError'
  | 'SecurityError'
  | 'AbortError'
  | 'NotSupportedError'
  | 'UnknownError'
  | 'GeolocationPositionError';

export interface PermissionErrorOptions {
  name: PermissionErrorName;
  capability: Capability;
  /** Spec numeric code; currently only geolocation sets it. */
  code?: number;
  advice?: readonly Advice[];
  cause?: unknown;
}
