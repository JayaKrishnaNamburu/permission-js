import { CapabilityAccess } from '../capability';
import { PermissionError } from '../errors';
import type { NotificationsHandle, PermissionState } from '../types';

type NotificationConstructor = typeof Notification;

type RequestPermissionResult = Promise<NotificationPermission> | undefined;

type LegacyNotificationConstructor = {
  requestPermission(
    callback?: (permission: NotificationPermission) => void,
  ): RequestPermissionResult;
};

function getNotification(): NotificationConstructor | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return (window as Window & { Notification?: NotificationConstructor }).Notification;
}

function requestPermission(
  NotificationCtor: NotificationConstructor,
): Promise<NotificationPermission> {
  const legacyCtor = NotificationCtor as unknown as LegacyNotificationConstructor;

  try {
    const result = legacyCtor.requestPermission();
    if (result && typeof result.then === 'function') {
      return Promise.resolve(result);
    }

    return new Promise<NotificationPermission>((resolve) => {
      legacyCtor.requestPermission((permission) => resolve(permission));
    });
  } catch (error) {
    return Promise.reject(error);
  }
}

export class NotificationsAccess extends CapabilityAccess<'notifications'> {
  readonly capability = 'notifications' as const;

  protected isSupported(): boolean {
    return typeof getNotification() === 'function';
  }

  protected override async readState(): Promise<PermissionState | null> {
    const NotificationCtor = getNotification();
    if (NotificationCtor) {
      const permission = NotificationCtor.permission;
      return permission === 'default' ? 'prompt' : permission;
    }

    return super.readState();
  }

  protected createHandle(): NotificationsHandle {
    const NotificationCtor = getNotification();
    if (!NotificationCtor) {
      throw new PermissionError({
        capability: 'notifications',
        reason: 'unsupported',
      });
    }

    return {
      get permission() {
        return NotificationCtor.permission;
      },
      requestPermission: () => requestPermission(NotificationCtor),
      create: (title, options) => new NotificationCtor(title, options),
    };
  }
}
