# @permissionjs/core

Browser permission APIs, made consistent for camera, microphone, geolocation,
notifications, and clipboard.

The browser provides the permission APIs, but not a consistent answer across
browsers. This package handles those inconsistencies: one typed client for the
six capabilities we cover, with feature detection and browser-specific fallbacks.
Bowser supplies the browser and engine facts for the special-case branches; the
actual APIs remain the source of truth.

`inspect()` and `snapshot()` never prompt. They return the platform
facts (`supported`, `state`, `queryable`, `secureContext`, `inIframe`,
`userActivation`, `policy`) plus derived `canRequest` and `advice`. Acquisition
methods return the resource or a `PermissionError` carrying the browser's error
`name` (and geolocation `code`).

## Install

```sh
pnpm add @permissionjs/core
```

## Usage

```ts
import { PermissionClient, PermissionError } from '@permissionjs/core';

const permissions = new PermissionClient();
const snapshot = await permissions.snapshot();
const diagnostic = snapshot.camera;
const button = document.querySelector('button');
const video = document.querySelector('video');

const blocked =
  !diagnostic.supported ||
  !diagnostic.secureContext ||
  diagnostic.policy.allowed === false ||
  diagnostic.state === 'denied';

if (!blocked) {
  // Call this from a click handler, never on mount.
  button?.addEventListener('click', async () => {
    try {
      const session = await permissions.camera.acquire({ video: true });
      if (video) video.srcObject = session.stream;
    } catch (error) {
      if (error instanceof PermissionError) {
        console.log(error.name, error.advice);
      }
    }
  });
}
```

Other capabilities use the same shape:

```ts
await permissions.microphone.acquire({ audio: true });
await permissions.geolocation.get({ timeout: 10_000 });
await permissions.notifications.request();
await permissions.clipboard.writeText('copied');
await permissions.clipboard.readText();
```

Single-capability imports avoid the client:

```ts
import { CameraAccess } from '@permissionjs/core/camera';

const camera = new CameraAccess();
const diagnostic = await camera.inspect();
```

## Rules

1. Inspect before acquiring.
2. Acquire only from a click or tap handler.
3. Branch on `PermissionError.name`, and on `error.code` for geolocation.
4. `reset()` is best-effort; `reset: false` is normal.
5. Call `session.stop()` when a media preview closes.

## Docs

Install the agent skill with:

```sh
npx skills add JayaKrishnaNamburu/permission-js --skill permissionjs
```
