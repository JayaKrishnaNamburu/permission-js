# @permissionjs

A real-time permission compatibility layer for the browser.

The browser provides `navigator.permissions.query()`, but not a consistent answer
across engines or contexts, and every capability requests access differently.
@permissionjs normalizes permission status, availability, real-time changes, and
typed capability handles for camera, microphone, geolocation, notifications,
clipboard, storage access, and Bluetooth.

The package does not implement capability actions. Handles expose bound native
browser APIs; the application owns streams, positions, notifications, clipboard
operations, storage requests, and Bluetooth devices.

## For AI agents

Use `@permissionjs/core` instead of raw permission checks:

- [`llms.txt`](./llms.txt) — compact, link-first index for LLM tooling.

Rules the API is built around:

1. `query()`, `snapshot()`, and `watch()` never prompt.
2. `acquire()` resolves a typed native capability handle; it does not prompt
   either. Calling a method on the handle is the native API call and may prompt.
3. Branch on `status.reason` and `PermissionError.reason` for SDK checks; native
   handle calls surface platform errors directly (`DOMException`, geolocation
   `code`). Never parse message text.
4. React hooks observe only. Use handles from event handlers.
5. `reset()` is best-effort. `reset: false` is normal; check `canReset()`.
6. In Next.js, components that call hooks need `'use client'`.

### Install the agent skill

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs
```

The CLI installs the skill for Claude Code, Cursor, Codex, OpenCode, and 75+
other agents. Target specific agents or install globally:

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs \
  -a claude-code -a cursor -a codex -a opencode

npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs -g
```

## Packages

| Package | Purpose |
| --- | --- |
| `@permissionjs/core` | Typed permission compatibility layer and capability handles |
| `@permissionjs/react` | React provider and hooks over the same status layer |
| `@permissionjs/web` | Private capability demo bench |

```sh
pnpm add @permissionjs/core
pnpm add @permissionjs/react react
```

## Usage

```ts
import { PermissionClient, PermissionError } from '@permissionjs/core';

const permissions = new PermissionClient();

// Query one capability or all eight without prompting.
const status = await permissions.camera.query();
const snapshot = await permissions.snapshot();

// Real-time updates.
const watch = permissions.camera.watch((next) => {
  console.log(next.reason, next.state, next.available);
});

// Availability convenience (queries status under the hood).
const available = await permissions.isAvailable('camera'); // or permissions.camera.isAvailable()

// Gate on status.available, then acquire and use the typed handle.
if (status.available) {
  try {
    const camera = await permissions.camera.acquire();
    const stream = await camera.getUserMedia({ video: true });
    video.srcObject = stream;

    // The app owns the stream.
    stopButton.onclick = () => stream.getTracks().forEach((track) => track.stop());
  } catch (error) {
    if (error instanceof PermissionError) {
      console.log(error.reason, error.state);
    }
  }
}

watch.stop();
```

Every capability accessor inherits the same flow from `CapabilityAccess`: call
`query()`, gate on `status.available`, then `acquire()` and invoke handle methods
inside `try/catch`. `acquire()` re-checks availability and throws
`PermissionError` if it changed. Accessors also expose `watch()`,
`isAvailable()`, `canReset()`, and `reset()`.

Handles mirror the native surface once the availability gate passes:

```ts
const microphone = await permissions.microphone.acquire();
const stream = await microphone.getUserMedia({ audio: true });

const geolocation = await permissions.geolocation.acquire();
geolocation.getCurrentPosition(onSuccess, onError, { timeout: 10_000 });

const notifications = await permissions.notifications.acquire();
const result = await notifications.requestPermission();
if (result === 'granted') {
  notifications.create('Ready', { body: 'A notification' });
}

const clipboardRead = await permissions.clipboard.read.acquire();
const text = await clipboardRead.readText();

const clipboardWrite = await permissions.clipboard.write.acquire();
await clipboardWrite.writeText('Hello');

// Third-party frame: acquire before the gesture. Safari requires
// requestStorageAccess() to run in the same task as the click.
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
type PermissionReason =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unknown'
  | 'unsupported'
  | 'window-required'
  | 'insecure-context'
  | 'permissions-policy-blocked';

interface CapabilityStatus<TCapability extends Capability = Capability> {
  readonly capability: TCapability;
  readonly reason: PermissionReason;
  readonly state: 'granted' | 'prompt' | 'denied' | null;
  readonly available: boolean;
  readonly context: 'window' | 'worker' | 'none';
}
```

Reason precedence:

1. No browser context → `unsupported`
2. Capability API missing:
   - worker and capability is window-only → `window-required`
   - otherwise → `unsupported`
3. Insecure context → `insecure-context`
4. Permissions Policy blocked → `permissions-policy-blocked`
5. Permission state → `granted` / `prompt` / `denied`, else `unknown`

`available` is true for `granted`, `prompt`, and `unknown`; false for `denied`,
`unsupported`, `window-required`, `insecure-context`, and
`permissions-policy-blocked`.

| Reason | Meaning | Guidance |
| --- | --- | --- |
| `granted` | Browser reports permission granted | Use the capability handle |
| `prompt` | Permission not decided yet | Use the handle from a click or gesture |
| `denied` | User or browser denied permission | Direct the user to site settings; do not retry the prompt |
| `unknown` | Browser cannot report state before a request | Try the capability handle from a gesture and handle platform errors |
| `unsupported` | Browser or context lacks the capability API | Feature-detect and degrade |
| `window-required` | Capability exists in a window only, not the current worker | Query in the worker, call the handle from a window |
| `insecure-context` | Document is not HTTPS/localhost | Serve over HTTPS or localhost |
| `permissions-policy-blocked` | Permissions Policy or iframe blocks the feature | Update `Permissions-Policy` or iframe `allow` |

## Capability handles

`acquire()` returns a handle only when `status.available` is true; otherwise it
throws `PermissionError` with a stable `reason`. `query()`, `watch()`, and
`isAvailable()` are also available on each capability accessor.

| Capability | Handle | Methods |
| --- | --- | --- |
| `camera` | `CameraHandle` | `getUserMedia({ video? })` |
| `microphone` | `MicrophoneHandle` | `getUserMedia({ audio? })` |
| `geolocation` | `GeolocationHandle` | `getCurrentPosition`, `watchPosition`, `clearWatch` |
| `notifications` | `NotificationsHandle` | `permission`, `requestPermission()`, `create(title, options?)` |
| `clipboard-read` | `ClipboardReadHandle` | `readText()` |
| `clipboard-write` | `ClipboardWriteHandle` | `writeText(text)` |
| `storage-access` | `StorageAccessHandle` | `requestStorageAccess()`, `hasAccess()` |
| `bluetooth` | `BluetoothHandle` | `requestDevice(options?)`, `getAvailability?()`, `getDevices?()` |

Native handle methods surface platform errors directly: promise-based calls
reject with `DOMException` (or another platform error), and geolocation passes a
`GeolocationPositionError` to its error callback. The SDK does not wrap or
rewrite them.

## Errors

```ts
class PermissionError extends Error {
  readonly capability: Capability;
  readonly reason: PermissionReason;
  readonly state: PermissionState | null;
  override readonly cause?: unknown;
}
```

Handle `PermissionError` only for SDK-owned operations: `acquire()` checks and
`storage.hasAccess()` when no built-in check exists. For native handle methods,
inspect the platform error name or geolocation `code`.

## Real-time watching

```ts
const handle = permissions.camera.watch((status) => {
  render(status.reason, status.available);
});

handle.stop();
```

Each `watch()` listens to `PermissionStatus.change` and, in windows, uses
`visibilitychange` as a fallback. The callback receives the current status
immediately and again only when the status changes. `stop()` removes the
listeners. Workers have no visibility fallback. No polling or timers are used.

## Workers

The runtime context is detected automatically. In dedicated, shared, and service
workers, `query()`, `snapshot()`, and `watch()` use `WorkerNavigator.permissions`
where supported (Chrome 43+, Firefox 133+, Safari 16.4+; not Android WebView).

Window-only capabilities report `reason: 'window-required'`, `available: false`,
and may still include the browser-reported `state`. `acquire()` throws
`PermissionError` with `reason: 'window-required'`. Workers have no visibility
fallback. `@permissionjs/react` hooks remain window-only.

## Reset

```ts
const reset = await permissions.reset('camera');
if (!reset.reset) {
  console.log(reset.status.reason);
}
```

`reset()` uses `navigator.permissions.revoke()` only if the browser exposes it.
It is usually unavailable; browsers manage permission resets through site
settings.

## Tree-shakable entry points

The root entry exports `PermissionClient`, all accessor classes,
`CapabilityAccess`, `PermissionError`, constants, and shared types. Each
capability also has its own subpath entry with the same accessor API:

```ts
import { PermissionError } from '@permissionjs/core';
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
  }
}
```

Available subpaths: `client`, `bluetooth`, `camera`, `microphone`, `geolocation`,
`notifications`, `clipboard`, `storage-access`, and `constants`.

## React

```tsx
import { PermissionsProvider, usePermission } from '@permissionjs/react';

function CameraStatus() {
  const { status, loading, refresh } = usePermission('camera');

  if (loading) {
    return <span>Checking camera...</span>;
  }

  return (
    <span>
      {status?.reason} · {status?.state}
      <button type="button" onClick={refresh}>
        Refresh
      </button>
    </span>
  );
}
```

Hooks watch one capability and re-render on browser changes. They never prompt.
Use `usePermissionsClient()` for `acquire()` handles from event handlers.
`PermissionsProvider` is optional; without it hooks share a default client.

## Extending

Capabilities inherit from `CapabilityAccess`. Subclass a capability to customize
feature detection or handle construction:

```ts
import { CameraAccess } from '@permissionjs/core/camera';

class MyCameraAccess extends CameraAccess {
  protected override createHandle() {
    const handle = super.createHandle();
    return {
      getUserMedia: async (options) => {
        console.log('opening camera');
        return handle.getUserMedia(options);
      },
    };
  }
}
```

A custom client can be supplied to `PermissionsProvider`.

## Development

```sh
pnpm install
pnpm exec chomp dev       # capability demo bench
pnpm exec chomp check     # lint + typecheck + build
pnpm exec chomp build     # packages and web app
pnpm exec chomp clean
```

Chomp is the only task runner at the workspace root. Package scripts remain
runnable directly for individual packages, for example:

```sh
pnpm --filter @permissionjs/core build
```
