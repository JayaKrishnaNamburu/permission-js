import type { MicrophoneOptions } from '../types';
import { MediaAccess } from './media';

/**
 * Microphone capability. Use it standalone for a minimal bundle, or through
 * `PermissionClient.microphone`.
 *
 * @example
 * ```ts
 * import { MicrophoneAccess } from '@permissionjs/core/microphone';
 *
 * const microphone = new MicrophoneAccess();
 * const diagnostic = await microphone.inspect();
 * const session = await microphone.acquire({ audio: true });
 * ```
 */
export class MicrophoneAccess extends MediaAccess<MicrophoneOptions> {
  constructor() {
    super('microphone', (options) => ({
      audio: options?.audio ?? true,
    }));
  }
}
