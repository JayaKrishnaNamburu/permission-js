import { AccessGuard } from '../access';
import { ADVICE, createDiagnostic, diagnosticToError, withPolicyHint } from '../diagnostics';
import { queryPermissionState, requireBrowser } from '../environment';
import { PermissionError } from '../errors';
import { canResetPermission, resetPermission } from '../reset';
import type {
  CapabilityDiagnostic,
  GeolocationOptions,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from '../types';
import { watchPermission } from '../watch';

/**
 * Geolocation capability. Use it standalone for a minimal bundle, or through
 * `PermissionClient.geolocation`.
 *
 * @example
 * ```ts
 * import { GeolocationAccess } from '@permissionjs/core/geolocation';
 *
 * const geolocation = new GeolocationAccess();
 * const diagnostic = await geolocation.inspect();
 * const position = await geolocation.get({ timeout: 10_000 });
 * ```
 */
export class GeolocationAccess extends AccessGuard {
  /** Reports location facts without prompting. */
  async inspect(): Promise<CapabilityDiagnostic> {
    const { base, blocked } = this.environment('geolocation');
    if (blocked) {
      return blocked;
    }

    const geolocation = navigator.geolocation;
    if (!geolocation?.getCurrentPosition) {
      return createDiagnostic(base, {
        supported: false,
        advice: [ADVICE.unsupported],
      });
    }

    const query = await queryPermissionState('geolocation');

    if (query.queryable && query.state === 'denied') {
      return createDiagnostic(base, {
        state: 'denied',
        queryable: true,
        advice: withPolicyHint(base, [ADVICE.settings]),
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
        advice: [],
      });
    }

    return createDiagnostic(base, {
      canRequest: true,
      advice: [ADVICE.notQueryable],
    });
  }

  /** Observes geolocation and emits immediately. Stop the handle on unmount. */
  watch(listener: PermissionWatcher): WatchHandle {
    return watchPermission('geolocation', () => this.inspect(), listener);
  }

  /** Whether this browser exposes `navigator.permissions.revoke()`. */
  canReset(): boolean {
    return canResetPermission();
  }

  /**
   * Best-effort reset for geolocation. `reset: false` is a normal result; show
   * `diagnostic.advice`.
   */
  reset(): Promise<ResetResult> {
    return resetPermission('geolocation', () => this.inspect());
  }

  /**
   * Reads the current position.
   *
   * Call from a click or tap handler. Rejects with a {@link PermissionError}
   * named `GeolocationPositionError` and the spec `code` when access is denied
   * (1), unavailable (2), or times out (3).
   */
  async get(options?: GeolocationOptions): Promise<GeolocationPosition> {
    requireBrowser('geolocation');
    const diagnostic = await this.inspect();

    if (this.unavailable(diagnostic)) {
      throw diagnosticToError(diagnostic, 'Unable to read the current location.');
    }

    return new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => reject(this.normalizePositionError(error, diagnostic)),
        options,
      );
    });
  }

  private normalizePositionError(
    error: GeolocationPositionError,
    diagnostic: CapabilityDiagnostic,
  ): PermissionError {
    if (error.code === error.PERMISSION_DENIED) {
      return new PermissionError('Location access was denied.', {
        name: 'GeolocationPositionError',
        code: error.code,
        capability: 'geolocation',
        advice: diagnostic.advice.length > 0 ? diagnostic.advice : [ADVICE.settings],
        cause: error,
      });
    }

    if (error.code === error.POSITION_UNAVAILABLE) {
      return new PermissionError('Location is currently unavailable.', {
        name: 'GeolocationPositionError',
        code: error.code,
        capability: 'geolocation',
        advice: diagnostic.advice,
        cause: error,
      });
    }

    return new PermissionError('The location request timed out.', {
      name: 'GeolocationPositionError',
      code: error.code,
      capability: 'geolocation',
      advice: diagnostic.advice,
      cause: error,
    });
  }
}
