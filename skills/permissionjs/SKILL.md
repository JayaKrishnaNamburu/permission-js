---
name: permissionjs
description: Browser permissions and capability access for camera, microphone, geolocation, notifications, and clipboard in web apps, including React and Next.js. Use when a task needs getUserMedia, media capture, location, web notifications, copy/paste, a permission status or settings panel, a batch permission snapshot, resetting permission, or debugging denied/blocked access, Permissions-Policy headers, iframe allow attributes, insecure contexts, or iOS/Safari quirks. Prefer @permissionjs/core or @permissionjs/react over raw navigator APIs.
---

# @permissionjs

One API for six browser capabilities. Instead of returning a boolean, it returns
a diagnostic that explains *why* access fails and what to do about it.

Capabilities: `camera`, `microphone`, `geolocation`, `notifications`,
`clipboard-read`, `clipboard-write`.

Packages:

- `@permissionjs/core` — framework-independent client and capability accessors.
- `@permissionjs/react` — provider plus `usePermission` hook.

```sh
pnpm add @permissionjs/core
pnpm add @permissionjs/react react
```

If installation fails, report the error instead of silently substituting a
different library.

The root entry exports the client and the accessor classes. Subpaths such as
`@permissionjs/core/camera` avoid pulling the client into the bundle;
`CaptureSession` is exported from `@permissionjs/core/media` and from the root.

## Choose the API

| Task | Use |
| --- | --- |
| Is the capability available? What will the user see? | `client.inspect(capability)` |
| What browser / OS is this? | `getBrowserInfo()` from `@permissionjs/core/browser`, or `client.getBrowserInfo()` |
| All capability states before rendering | `client.snapshot()` |
| Try to reset a grant | `client.reset(capability)`; check `client.canReset()` first |
| Reset one imported accessor | `camera.canReset()` / `camera.reset()` |
| Minimal bundle, one capability | `new CameraAccess()` from `@permissionjs/core/camera` |
| Camera preview, photo, video | `client.camera.acquire({ video: true })` |
| Microphone recording, voice input | `client.microphone.acquire({ audio: true })` |
| Current location | `client.geolocation.get({ timeout: 10_000 })` |
| Web notifications | `client.notifications.request()` |
| Copy / paste | `client.clipboard.writeText(text)` / `client.clipboard.readText()` |
| React status UI | `usePermission(capability)` |
| Watch one imported accessor | `camera.watch(listener)` / `clipboard.watch('clipboard-read', listener)` |

## Rules

1. **Snapshot or inspect before acquiring.** `snapshot()` and `inspect()` never
   prompt. Render the button or message from `supported`, `secureContext`,
   `policy`, `state`, `canRequest`, and `advice`; request only after a deliberate
   user action.
2. **Acquire only from a user gesture.** Call `acquire()`, `get()`, `request()`,
   `readText()`, and `writeText()` from a click or tap handler. Never from
   `useEffect`, a mount handler, or module scope.
3. **Hooks observe; they never request.** In React, render with `usePermission`
   and request from an event handler.
4. **One capability per gesture.** Do not fire several permission prompts from
   one click.
5. **Branch on `PermissionError.name`, and on `error.code` for geolocation.**
   Never parse message text. Show `error.advice` to the user.
6. **Treat `reset()` as best-effort.** `reset: false` is a normal result when
   the browser lacks `permissions.revoke()`. Check `canReset()` and show
   `diagnostic.advice` instead of promising a reset.
7. **Stop media sessions.** Call `session.stop()` on unmount or when the preview
   closes. Use `session.onEnded()` for revocation or unplugging.
8. **Next.js:** components that call hooks need `'use client'`. Importing the
   packages is SSR-safe; calls during SSR report `supported: false`.

## Vanilla TypeScript

```ts
import { PermissionClient, PermissionError } from '@permissionjs/core';

const permissions = new PermissionClient();

const button = document.querySelector('#start-camera');
const video = document.querySelector('video');

button?.addEventListener('click', async () => {
  const diagnostic = await permissions.inspect('camera');

  if (
    !diagnostic.supported ||
    !diagnostic.secureContext ||
    diagnostic.policy.allowed === false ||
    diagnostic.state === 'denied'
  ) {
    console.warn(diagnostic.state, diagnostic.advice);
    return;
  }

  try {
    const session = await permissions.camera.acquire({ video: true });
    if (video) {
      video.srcObject = session.stream;
    }
    session.onEnded(() => {
      // Camera was revoked or unplugged.
    });
  } catch (error) {
    if (error instanceof PermissionError) {
      console.log(error.name, error.code, error.advice);
    }
  }
});
```

## React camera preview

```tsx
'use client';

import type { CaptureSession } from '@permissionjs/core/media';
import { usePermission, usePermissionsClient } from '@permissionjs/react';
import { useEffect, useRef, useState } from 'react';

export function CameraPreview() {
  const client = usePermissionsClient();
  const { diagnostic } = usePermission('camera');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [session, setSession] = useState<CaptureSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => session?.stop(), [session]);

  async function start() {
    try {
      const next = await client.camera.acquire({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = next.stream;
      }
      setSession(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Camera unavailable');
    }
  }

  return (
    <div>
      <video ref={videoRef} autoPlay playsInline muted />
      <button
        type="button"
        onClick={start}
        disabled={
          !diagnostic ||
          !diagnostic.supported ||
          !diagnostic.secureContext ||
          diagnostic.policy.allowed === false ||
          diagnostic.state === 'denied'
        }
      >
        Start camera
      </button>
      {diagnostic?.advice.map((item) => <p key={item.id}>{item.message}</p>)}
      {error ? <p>{error}</p> : null}
    </div>
  );
}
```

Wrap the tree once if you want a shared or subclassed client:

```tsx
import { PermissionsProvider } from '@permissionjs/react';
import { PermissionClient } from '@permissionjs/core';

const permissions = new PermissionClient();

export function App({ children }: { children: React.ReactNode }) {
  return <PermissionsProvider client={permissions}>{children}</PermissionsProvider>;
}
```

## Other capabilities

```ts
// Geolocation
const position = await permissions.geolocation.get({
  enableHighAccuracy: true,
  timeout: 10_000,
});
console.log(position.coords.latitude, position.coords.longitude);

// Notifications: 'default' | 'granted' | 'denied'
const result = await permissions.notifications.request();
if (result === 'granted') {
  new Notification('Ready');
}

// Clipboard
await permissions.clipboard.writeText('Copied');
const text = await permissions.clipboard.readText();
```

## Diagnostics

`inspect()` resolves with:

```ts
interface CapabilityDiagnostic {
  capability: Capability;
  supported: boolean;      // the browser exposes the API; false during SSR
  state: 'granted' | 'prompt' | 'denied' | null; // null = the browser did not report
  queryable: boolean;      // the browser can report state
  secureContext: boolean;
  inIframe: boolean;
  userActivation: boolean;
  policy: { allowed: boolean | 'unknown'; source: 'feature-policy' | 'unknown' };
  canRequest: boolean;     // a request is worth attempting
  advice: { id: string; message: string; url?: string }[];
}
```

```ts
if (!diagnostic.supported || !diagnostic.secureContext) {
  // The document cannot use the API; show advice.
} else if (diagnostic.policy.allowed === false) {
  // The embedding page blocks it; update Permissions-Policy or iframe allow.
} else if (diagnostic.state === 'denied') {
  // Browser settings are the only fix; do not call acquire() again.
} else {
  // Show a button that calls acquire(). canRequest says whether a prompt is expected.
}
```

## Troubleshooting

| Signal | Fix |
| --- | --- |
| `state: 'denied'` | User must re-enable it in browser site settings. Re-requesting does nothing. `reset()` only works if the browser exposes `permissions.revoke()`. |
| `reset()` returned `reset: false` | Normal when the browser lacks `permissions.revoke()` or keeps the grant. Show `diagnostic.advice`; the user must use site controls. |
| `policy.allowed === false` | Parent page sets `Permissions-Policy`; for iframes add `allow="camera; microphone"`. |
| `secureContext === false` | Serve over HTTPS or localhost. |
| Advice `install-pwa` | iOS notifications need the site added to the Home Screen. |
| Advice `connect-device` | No matching hardware; show a fallback. |
| `supported === false` | Browser lacks the API; feature-detect and degrade. |
| `queryable === false`, `state: null` | Firefox/Safari cannot report state; request from a gesture and handle the result. |
| Error `NotReadableError` | Another app holds the device; ask the user to close it. |
| Error `NotAllowedError` with `request-dismissed` advice | The prompt was dismissed; retry from a fresh gesture. |
| Error `GeolocationPositionError` code `1` | Location denied; browser settings are the fix. |

## Do not

- Use `navigator.permissions.query()` directly: names and support differ across
  browsers, and Safari/Firefox often report no state (`state: null`).
- Call `getUserMedia` in `useEffect`: it prompts on mount and often gets blocked.
- Treat `denied` as retryable: the browser will not show the prompt again.
- Promise a reset control: `reset()` is usually unavailable and can return
  `reset: false` even when it exists.
- Parse error messages: use `error.name` and, for geolocation, `error.code`.
- Forget `playsInline` and `muted` on iOS video previews.
