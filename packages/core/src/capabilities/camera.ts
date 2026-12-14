import { CapabilityAccess } from '../capability';
import type { CameraHandle, CameraOptions } from '../types';

export class CameraAccess extends CapabilityAccess<'camera'> {
  readonly capability = 'camera' as const;

  protected isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
    );
  }

  protected createHandle(): CameraHandle {
    const mediaDevices = navigator.mediaDevices;
    return {
      getUserMedia: (options: CameraOptions = {}) =>
        mediaDevices.getUserMedia({ video: options.video ?? true }),
    };
  }
}
