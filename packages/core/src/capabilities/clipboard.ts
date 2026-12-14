import { CapabilityAccess } from '../capability';
import { PermissionError } from '../errors';
import type { ClipboardReadHandle, ClipboardWriteHandle } from '../types';

function getClipboard(): Clipboard | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return (navigator as Navigator & { clipboard?: Clipboard }).clipboard;
}

export class ClipboardReadAccess extends CapabilityAccess<'clipboard-read'> {
  readonly capability = 'clipboard-read' as const;

  protected isSupported(): boolean {
    return typeof getClipboard()?.readText === 'function';
  }

  protected createHandle(): ClipboardReadHandle {
    const clipboard = getClipboard();
    if (!clipboard) {
      throw new PermissionError({
        capability: 'clipboard-read',
        reason: 'unsupported',
      });
    }

    return {
      readText: () => clipboard.readText(),
    };
  }
}

export class ClipboardWriteAccess extends CapabilityAccess<'clipboard-write'> {
  readonly capability = 'clipboard-write' as const;

  protected isSupported(): boolean {
    return typeof getClipboard()?.writeText === 'function';
  }

  protected createHandle(): ClipboardWriteHandle {
    const clipboard = getClipboard();
    if (!clipboard) {
      throw new PermissionError({
        capability: 'clipboard-write',
        reason: 'unsupported',
      });
    }

    return {
      writeText: (text) => clipboard.writeText(text),
    };
  }
}

export class ClipboardAccess {
  readonly read = new ClipboardReadAccess();
  readonly write = new ClipboardWriteAccess();
}
