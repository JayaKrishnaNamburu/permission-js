import { AccessGuard } from '../access';
import { ADVICE, createDiagnostic, diagnosticToError } from '../diagnostics';
import { isFirefox, isIOS, isStandalone, isWebKit, requireBrowser } from '../environment';
import { PermissionError } from '../errors';
import { canResetPermission, resetPermission } from '../reset';
import type {
  CapabilityDiagnostic,
  NotificationPermissionResult,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from '../types';
import { watchPermission } from '../watch';

type NotificationConstructor = typeof Notification;

/**
 * Web Notifications capability. Use it standalone for a minimal bundle, or
 * through `PermissionClient.notifications`.
 *
 * @example
 * ```ts
 * import { NotificationsAccess } from '@permissionjs/core/notifications';
 *
 * const notifications = new NotificationsAccess();
 * const diagnostic = await notifications.inspect();
 * const result = await notifications.request(); // call from a gesture
 * ```
 */
export class NotificationsAccess extends AccessGuard {
  /** Reports notification facts without prompting. */
  async inspect(): Promise<CapabilityDiagnostic> {
    const { base, blocked } = this.environment('notifications');
    if (blocked) {
      return blocked;
    }

    const NotificationCtor = this.getNotification();
    if (!NotificationCtor) {
      return createDiagnostic(base, {
        supported: false,
        advice: [ADVICE.unsupported],
      });
    }

    const requiresGesture = isWebKit() || isFirefox();
    const permission = NotificationCtor.permission;
    const state = permission === 'default' ? 'prompt' : permission;

    if (isIOS() && !isStandalone() && state === 'prompt') {
      return createDiagnostic(base, {
        state: 'prompt',
        queryable: true,
        advice: [ADVICE.install],
      });
    }

    if (state === 'denied') {
      return createDiagnostic(base, {
        state: 'denied',
        queryable: true,
        advice: [ADVICE.settings],
      });
    }

    if (state === 'granted') {
      return createDiagnostic(base, {
        state: 'granted',
        queryable: true,
        advice: [],
      });
    }

    return createDiagnostic(base, {
      state: 'prompt',
      queryable: true,
      canRequest: true,
      advice: requiresGesture ? [ADVICE.gesture] : [],
    });
  }

  /** Observes notifications and emits immediately. Stop the handle on unmount. */
  watch(listener: PermissionWatcher): WatchHandle {
    return watchPermission('notifications', () => this.inspect(), listener);
  }

  /** Whether this browser exposes `navigator.permissions.revoke()`. */
  canReset(): boolean {
    return canResetPermission();
  }

  /**
   * Best-effort reset for notifications. `reset: false` is a normal result;
   * show `diagnostic.advice`.
   */
  reset(): Promise<ResetResult> {
    return resetPermission('notifications', () => this.inspect());
  }

  /**
   * Requests notification permission and resolves with the browser result.
   *
   * Call from a click or tap handler. When the user blocks the prompt, this
   * resolves to `'denied'`; it throws a {@link PermissionError} only when the
   * request cannot be attempted (unsupported, insecure context, policy block,
   * or the iOS Home Screen requirement).
   */
  async request(): Promise<NotificationPermissionResult> {
    requireBrowser('notifications');
    const diagnostic = await this.inspect();

    if (
      !diagnostic.supported ||
      !diagnostic.secureContext ||
      diagnostic.policy.allowed === false ||
      (!diagnostic.canRequest && diagnostic.state === 'prompt')
    ) {
      throw diagnosticToError(diagnostic, 'Unable to request notification permission.');
    }

    const NotificationCtor = this.getNotification();
    if (!NotificationCtor) {
      throw new PermissionError('This browser does not support notifications.', {
        name: 'NotSupportedError',
        capability: 'notifications',
        advice: [ADVICE.unsupported],
      });
    }

    if (NotificationCtor.permission !== 'default') {
      return NotificationCtor.permission;
    }

    try {
      const result = NotificationCtor.requestPermission();
      if (this.isPromiseLike<NotificationPermissionResult>(result)) {
        return await result;
      }

      return await new Promise<NotificationPermissionResult>((resolve) => {
        NotificationCtor.requestPermission((permission) => resolve(permission));
      });
    } catch (error) {
      throw new PermissionError('Unable to request notification permission.', {
        name: 'UnknownError',
        capability: 'notifications',
        advice: diagnostic.advice,
        cause: error,
      });
    }
  }

  private getNotification(): NotificationConstructor | undefined {
    if (typeof window === 'undefined') {
      return undefined;
    }
    return (window as Window & { Notification?: NotificationConstructor }).Notification;
  }

  private isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
    return typeof value === 'object' && value !== null && 'then' in value;
  }
}
