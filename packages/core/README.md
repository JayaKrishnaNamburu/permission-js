# @permissionjs/core

Real-time browser permission compatibility layer for camera, microphone,
geolocation, notifications, clipboard, storage access, and Bluetooth.

The package normalizes permission status across browsers and contexts, watches
state changes, and returns typed handles to bound native browser APIs. It does
not implement capability actions; the application owns streams, positions,
notifications, clipboard operations, storage requests, and Bluetooth devices.

## Install

```sh
pnpm add @permissionjs/core
```

## Usage

```ts
import { PermissionClient, PermissionError } from '@permissionjs/core';

const permissions = new PermissionClient();

const status = await permissions.camera.query();
if (status.available) {
  try {
    const camera = await permissions.camera.acquire();
    const stream = await camera.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (error) {
    if (error instanceof PermissionError) {
      console.error(error.reason, error.state);
    }
  }
}

const watch = permissions.camera.watch((next) => {
  console.log(next.reason, next.state, next.available);
});
watch.stop();
```

Every capability accessor extends `CapabilityAccess` and exposes the same
`query()`, `watch()`, `isAvailable()`, `acquire()`, `canReset()`, and `reset()`
surface. Gate on `status.available` before acquiring; `acquire()` re-checks and
throws `PermissionError` if the capability is unavailable. Once the gate passes:

```ts
const camera = await permissions.camera.acquire();
const stream = await camera.getUserMedia({ video: true });

const microphone = await permissions.microphone.acquire();
const audio = await microphone.getUserMedia({ audio: true });

const geolocation = await permissions.geolocation.acquire();
geolocation.getCurrentPosition(onSuccess, onError, { timeout: 10_000 });

const notifications = await permissions.notifications.acquire();
const result = await notifications.requestPermission();

const clipboardRead = await permissions.clipboard.read.acquire();
const text = await clipboardRead.readText();

const clipboardWrite = await permissions.clipboard.write.acquire();
await clipboardWrite.writeText('copied');

// Acquire before the click; Safari requires the request in the click task.
const storage = await permissions.storageAccess.acquire();
button.addEventListener('click', async () => {
  await storage.requestStorageAccess();
  console.log(await storage.hasAccess());
});

// Web Bluetooth requires a secure context and a user gesture.
const bluetooth = await permissions.bluetooth.acquire();
const device = await bluetooth.requestDevice({ acceptAllDevices: true });
```

## Status

```ts
interface CapabilityStatus<TCapability extends Capability = Capability> {
  readonly capability: TCapability;
  readonly reason:
    | 'granted'
    | 'prompt'
    | 'denied'
    | 'unknown'
    | 'unsupported'
    | 'window-required'
    | 'insecure-context'
    | 'permissions-policy-blocked';
  readonly state: 'granted' | 'prompt' | 'denied' | null;
  readonly available: boolean;
  readonly context: 'window' | 'worker' | 'none';
}
```

`reason` precedence: no browser context → `unsupported`; missing capability API
→ `window-required` in a worker for a window-only capability, otherwise
`unsupported`; insecure context → `insecure-context`; Permissions Policy blocked
→ `permissions-policy-blocked`; then the browser permission state (`granted` /
`prompt` / `denied` / `unknown`).

`available` is true for `granted`, `prompt`, and `unknown`; false for the other
reasons. `snapshot()` maps every capability to its status; `query()`, `watch()`,
and `isAvailable()` are also available per accessor.

## Handles and errors

- `query()`, `snapshot()`, `watch()`, and `acquire()` never prompt.
- `acquire()` checks status and returns a typed handle, or throws
  `PermissionError` with `reason` and `state`.
- `storage.hasAccess()` may throw `PermissionError` when the browser exposes no
  built-in access check.
- `BluetoothHandle` exposes `requestDevice()`, plus `getAvailability()` and
  `getDevices()` only when the browser supports them.
- Handle methods call the native browser APIs directly, so prompts and platform
  errors happen there (`DOMException` rejections; geolocation error callbacks).
  The SDK does not wrap them, and the app owns any resulting resources.
- `reset()` is best-effort; `reset: false` is normal. Check `canReset()` first.

`PermissionError` fields: `capability`, `reason`, `state`, `cause`. Guidance
lives in the reason table in the repository README.

## Workers

The runtime context is detected automatically. In workers where
`WorkerNavigator.permissions` exists, `query()`, `snapshot()`, and `watch()`
report permission state. Window-only capabilities report
`reason: 'window-required'`, `available: false`, and `acquire()` throws
`PermissionError` with that reason.

## Single-capability imports

```ts
import { PermissionError } from '@permissionjs/core';
import { CameraAccess } from '@permissionjs/core/camera';

const cameraAccess = new CameraAccess();
const status = await cameraAccess.query();
if (!status.available) return;

try {
  const camera = await cameraAccess.acquire();
} catch (error) {
  if (error instanceof PermissionError) {
    console.error(error.reason, error.state);
  }
}
```

Available subpaths: `client`, `bluetooth`, `camera`, `microphone`, `geolocation`,
`notifications`, `clipboard`, `storage-access`, and `constants`.

## Docs

Install the agent skill with:

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs
```
