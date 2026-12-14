import { CapabilityAccess } from '../capability';
import type { MicrophoneHandle, MicrophoneOptions } from '../types';

export class MicrophoneAccess extends CapabilityAccess<'microphone'> {
  readonly capability = 'microphone' as const;

  protected isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
    );
  }

  protected createHandle(): MicrophoneHandle {
    const mediaDevices = navigator.mediaDevices;
    return {
      getUserMedia: (options: MicrophoneOptions = {}) =>
        mediaDevices.getUserMedia({ audio: options.audio ?? true }),
    };
  }
}
