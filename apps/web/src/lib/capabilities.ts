import type { Capability } from '@permissionjs/core';

export interface CapabilitySpec {
  capability: Capability;
  index: string;
  name: string;
  shortName: string;
  summary: string;
  apparatus: string;
  example: string;
}

export const CAPABILITIES: CapabilitySpec[] = [
  {
    capability: 'camera',
    index: '01',
    name: 'Camera',
    shortName: 'Camera',
    summary: 'Open a video preview from the default camera.',
    apparatus: 'Video preview',
    example: `import { PermissionError } from '@permissionjs/core';
import { CameraAccess } from '@permissionjs/core/camera';

const cameraAccess = new CameraAccess();
const status = await cameraAccess.query();
if (!status.available) return;

try {
  const camera = await cameraAccess.acquire();
  const stream = await camera.getUserMedia({ video: true });
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'microphone',
    index: '02',
    name: 'Microphone',
    shortName: 'Mic',
    summary: 'Watch the input level of the default microphone.',
    apparatus: 'Input level',
    example: `import { PermissionError } from '@permissionjs/core';
import { MicrophoneAccess } from '@permissionjs/core/microphone';

const microphoneAccess = new MicrophoneAccess();
const status = await microphoneAccess.query();
if (!status.available) return;

try {
  const microphone = await microphoneAccess.acquire();
  const stream = await microphone.getUserMedia({ audio: true });
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'geolocation',
    index: '03',
    name: 'Geolocation',
    shortName: 'Location',
    summary: 'Read one position fix, with its accuracy.',
    apparatus: 'Position fix',
    example: `import { PermissionError } from '@permissionjs/core';
import { GeolocationAccess } from '@permissionjs/core/geolocation';

const geolocationAccess = new GeolocationAccess();
const status = await geolocationAccess.query();
if (!status.available) return;

try {
  const geolocation = await geolocationAccess.acquire();

  geolocation.getCurrentPosition(onPosition, onError, {
    enableHighAccuracy: true,
    timeout: 12_000,
  });
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'notifications',
    index: '04',
    name: 'Notifications',
    shortName: 'Notify',
    summary: 'Ask for notification permission, then deliver a test.',
    apparatus: 'Delivery',
    example: `import { PermissionError } from '@permissionjs/core';
import { NotificationsAccess } from '@permissionjs/core/notifications';

const notificationsAccess = new NotificationsAccess();
const status = await notificationsAccess.query();
if (!status.available) return;

try {
  const notifications = await notificationsAccess.acquire();
  const result = await notifications.requestPermission();

  if (result === 'granted') {
    notifications.create('Ready');
  }
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'clipboard-read',
    index: '05',
    name: 'Clipboard read',
    shortName: 'Read',
    summary: 'Read whatever text is currently on the clipboard.',
    apparatus: 'Clipboard in',
    example: `import { PermissionError } from '@permissionjs/core';
import { ClipboardReadAccess } from '@permissionjs/core/clipboard';

const clipboardReadAccess = new ClipboardReadAccess();
const status = await clipboardReadAccess.query();
if (!status.available) return;

try {
  const clipboard = await clipboardReadAccess.acquire();
  const text = await clipboard.readText();
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'clipboard-write',
    index: '06',
    name: 'Clipboard write',
    shortName: 'Write',
    summary: 'Put text on the clipboard from a click.',
    apparatus: 'Clipboard out',
    example: `import { PermissionError } from '@permissionjs/core';
import { ClipboardWriteAccess } from '@permissionjs/core/clipboard';

const clipboardWriteAccess = new ClipboardWriteAccess();
const status = await clipboardWriteAccess.query();
if (!status.available) return;

try {
  const clipboard = await clipboardWriteAccess.acquire();
  await clipboard.writeText('Hello');
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'storage-access',
    index: '07',
    name: 'Storage access',
    shortName: 'Storage',
    summary: 'Check or request unpartitioned cookie access inside a third-party frame.',
    apparatus: 'Storage access',
    example: `import { PermissionError } from '@permissionjs/core';
import { StorageAccess } from '@permissionjs/core/storage-access';

const storageAccess = new StorageAccess();
const status = await storageAccess.query();
if (!status.available) return;

// Acquire before the gesture: Safari needs requestStorageAccess() in the click task.
try {
  const storage = await storageAccess.acquire();
  await storage.requestStorageAccess();

  const hasAccess = await storage.hasAccess();
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
  {
    capability: 'bluetooth',
    index: '08',
    name: 'Bluetooth',
    shortName: 'Bluetooth',
    summary: 'Request access to a nearby Bluetooth Low Energy device.',
    apparatus: 'Bluetooth device',
    example: `import { PermissionError } from '@permissionjs/core';
import { BluetoothAccess } from '@permissionjs/core/bluetooth';

const bluetoothAccess = new BluetoothAccess();
const status = await bluetoothAccess.query();
if (!status.available) return;

try {
  const bluetooth = await bluetoothAccess.acquire();
  const device = await bluetooth.requestDevice({ acceptAllDevices: true });
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  } else {
    console.error(error);
  }
}`,
  },
];
