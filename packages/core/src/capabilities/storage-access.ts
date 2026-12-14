import { CapabilityAccess } from '../capability';
import { PermissionError } from '../errors';
import type { StorageAccessHandle } from '../types';

interface StorageAccessDocument extends Document {
  hasUnpartitionedCookieAccess?: () => Promise<boolean>;
}

function getDocument(): StorageAccessDocument | undefined {
  if (typeof document === 'undefined') {
    return undefined;
  }
  return document as StorageAccessDocument;
}

// Acquire before the gesture; Safari requires requestStorageAccess in the click task.
export class StorageAccess extends CapabilityAccess<'storage-access'> {
  readonly capability = 'storage-access' as const;

  protected isSupported(): boolean {
    return typeof getDocument()?.requestStorageAccess === 'function';
  }

  protected createHandle(): StorageAccessHandle {
    const doc = getDocument();
    if (!doc?.requestStorageAccess) {
      throw new PermissionError({
        capability: 'storage-access',
        reason: 'unsupported',
      });
    }

    const requestStorageAccess = doc.requestStorageAccess.bind(doc);

    return {
      requestStorageAccess: () => requestStorageAccess(),
      hasAccess: async () => {
        if (typeof doc.hasUnpartitionedCookieAccess === 'function') {
          return doc.hasUnpartitionedCookieAccess();
        }
        if (typeof doc.hasStorageAccess === 'function') {
          return doc.hasStorageAccess();
        }
        throw new PermissionError({
          capability: 'storage-access',
          reason: 'unsupported',
        });
      },
    };
  }
}
