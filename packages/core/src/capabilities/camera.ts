import type { CameraOptions } from '../types';
import { MediaAccess } from './media';

/**
 * Camera capability. Use it standalone for a minimal bundle, or through
 * `PermissionClient.camera`.
 *
 * @example
 * ```ts
 * import { CameraAccess } from '@permissionjs/core/camera';
 *
 * const camera = new CameraAccess();
 * const diagnostic = await camera.inspect();
 *
 * const blocked =
 *   !diagnostic.supported ||
 *   !diagnostic.secureContext ||
 *   diagnostic.policy.allowed === false ||
 *   diagnostic.state === 'denied';
 *
 * if (!blocked) {
 *   button.addEventListener('click', async () => {
 *     const session = await camera.acquire({ video: true });
 *     video.srcObject = session.stream;
 *   });
 * }
 * ```
 */
export class CameraAccess extends MediaAccess<CameraOptions> {
  constructor() {
    super('camera', (options) => ({
      video: options?.video ?? true,
    }));
  }
}
