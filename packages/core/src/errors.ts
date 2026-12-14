import type { Advice, Capability, PermissionErrorName, PermissionErrorOptions } from './types';

/**
 * Normalized error thrown by acquisition methods.
 *
 * `name` is the platform error name (`NotAllowedError`, `NotFoundError`,
 * `NotReadableError`, `OverconstrainedError`, `SecurityError`, `AbortError`,
 * `NotSupportedError`, or `UnknownError`). Geolocation uses
 * `GeolocationPositionError` plus the spec numeric `code`. `advice` carries
 * recovery hints; `cause` preserves the original platform error.
 *
 * @example
 * ```ts
 * try {
 *   await permissions.camera.acquire();
 * } catch (error) {
 *   if (error instanceof PermissionError && error.name === 'NotAllowedError') {
 *     showSettingsHelp(error.advice);
 *   }
 * }
 * ```
 */
export class PermissionError extends Error {
  override name: PermissionErrorName;
  readonly capability: Capability;
  /** Spec numeric code; currently only geolocation sets it. */
  readonly code?: number;
  readonly advice: readonly Advice[];
  override readonly cause?: unknown;

  constructor(message: string, options: PermissionErrorOptions) {
    super(message);
    this.name = options.name;
    this.capability = options.capability;
    this.code = options.code;
    this.advice = options.advice ?? [];
    this.cause = options.cause;
  }
}
