import { CapabilityAccess } from '../capability';
import type { GeolocationHandle } from '../types';

export class GeolocationAccess extends CapabilityAccess<'geolocation'> {
  readonly capability = 'geolocation' as const;

  protected isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.geolocation?.getCurrentPosition === 'function'
    );
  }

  protected createHandle(): GeolocationHandle {
    const geolocation = navigator.geolocation;
    return {
      getCurrentPosition: (success, error, options) =>
        geolocation.getCurrentPosition(success, error, options),
      watchPosition: (success, error, options) =>
        geolocation.watchPosition(success, error, options),
      clearWatch: (watchId) => geolocation.clearWatch(watchId),
    };
  }
}
