---
name: permissionjs
description: Real-time browser permission compatibility for camera, microphone, geolocation, notifications, clipboard, storage access, and Bluetooth in web apps, including React and Next.js. Use when a task needs permission status, live permission watching, capability availability checks, typed native handles, getUserMedia, geolocation, notifications, clipboard, third-party storage access, Bluetooth device requests, or handling denied/blocked/insecure/worker contexts. Prefer @permissionjs/core or @permissionjs/react over raw permission checks.
---

# @permissionjs

A real-time permission compatibility layer for eight browser capabilities:
`camera`, `microphone`, `geolocation`, `notifications`, `clipboard-read`,
`clipboard-write`, `storage-access`, and `bluetooth`.

Packages:

- `@permissionjs/core` — framework-independent client, capability accessors, and typed native handles.
- `@permissionjs/react` — optional provider plus `usePermission` and `usePermissionsClient`.

```sh
pnpm add @permissionjs/core
pnpm add @permissionjs/react react
```

If installation fails, report the error instead of silently substituting a
different library.

## Choose the API

| Task | Use |
| --- | --- |
| Permission state and availability | `await client.query(capability)` or `client.camera.query()` |
| All capability statuses | `await client.snapshot()` |
| Live updates | `client.watch(capability, listener)` / `client.camera.watch(listener)` |
| Quick check | `await client.isAvailable(capability)` / `client.camera.isAvailable()` |
| Native capability handle | `await client.camera.acquire()` (or `client.acquire(capability)`) |
| Bluetooth device chooser | `const bt = await client.bluetooth.acquire(); await bt.requestDevice({ acceptAllDevices: true })` |
| Best-effort reset | `client.canReset()` then `client.reset(capability)` |
| React status UI | `usePermission(capability)` |
| React handle access | `usePermissionsClient()` in an event handler |

## Rules

1. **Query before using.** `query()`, `snapshot()`, and `watch()` never prompt.
   Render from `status.reason` and `status.available`.
2. **Acquire is passive; request from a gesture.** `acquire()` checks
   availability and returns a typed handle without prompting. Calling handle
   methods like `getUserMedia`, `getCurrentPosition`, `requestPermission`,
   `readText`, `writeText`, `requestStorageAccess`, or `requestDevice` is the
   native browser call and can prompt or fail. Invoke them from a click or tap
   handler, not from `useEffect` on mount.
3. **The app owns resources.** Stop media tracks, close resources, and handle
   platform errors directly (`DOMException` rejections; geolocation error
   callbacks with `code`).
4. **Hooks observe only.** `usePermission` returns `{ status, loading, refresh }`.
5. **Branch on reasons for SDK checks, native errors for handle calls.** Use
   `status.reason` / `PermissionError.reason` for SDK-owned checks, and platform
   error names or geolocation `code` for native handle calls. Never parse error
   message text. Reasons: `granted`, `prompt`, `denied`, `unknown`,
   `unsupported`, `window-required`, `insecure-context`, `permissions-policy-blocked`.
6. **Reset is best-effort.** `reset()` returns `{ reset, status }`; `reset: false`
   is normal. Check `canReset()` first.
7. **Storage access:** acquire the handle before the gesture, then call
   `handle.requestStorageAccess()` directly in the click task (Safari requires
   the same task). Use `handle.hasAccess()` for the frame check.
8. **Workers:** query/watch/snapshot work where `WorkerNavigator.permissions`
   exists. Window-only capabilities report `reason: 'window-required'` and
   `available: false`; acquire from a window. React hooks remain window-only.
9. **Next.js:** components that call hooks need `'use client'`. Imports are
   SSR-safe; SSR queries report `reason: 'unsupported'`.

## Vanilla TypeScript

```ts
import { PermissionClient, PermissionError } from '@permissionjs/core';

const permissions = new PermissionClient();
const button = document.querySelector('#start-camera');
const video = document.querySelector('video');

const watch = permissions.camera.watch((status) => {
  console.log(status.reason, status.available);
  if (button) button.disabled = !status.available;
});

button?.addEventListener('click', async () => {
  const status = await permissions.camera.query();
  if (!status.available) return;

  try {
    const camera = await permissions.camera.acquire();
    const stream = await camera.getUserMedia({ video: true });
    if (video) video.srcObject = stream;
  } catch (error) {
    if (error instanceof PermissionError) {
      console.log(error.reason, error.state);
    } else {
      console.log('Native media error', error);
    }
  }
});

watch.stop();
```

## React

```tsx
'use client';

import { usePermission, usePermissionsClient } from '@permissionjs/react';
import { useEffect, useRef, useState } from 'react';

export function CameraPreview() {
  const client = usePermissionsClient();
  const { status } = usePermission('camera');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  async function start() {
    try {
      const camera = await client.camera.acquire();
      const next = await camera.getUserMedia({ video: true });
      setStream(next);
      if (videoRef.current) videoRef.current.srcObject = next;
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div>
      <video ref={videoRef} autoPlay playsInline muted />
      <button type="button" onClick={start} disabled={!status?.available}>
        Start camera
      </button>
    </div>
  );
}
```

## Handles

| Capability | Handle methods |
| --- | --- |
| `camera` | `getUserMedia({ video? })` |
| `microphone` | `getUserMedia({ audio? })` |
| `geolocation` | `getCurrentPosition`, `watchPosition`, `clearWatch` |
| `notifications` | `permission`, `requestPermission()`, `create(title, options?)` |
| `clipboard-read` | `readText()` |
| `clipboard-write` | `writeText(text)` |
| `storage-access` | `requestStorageAccess()`, `hasAccess()` |
| `bluetooth` | `requestDevice(options?)`, optional `getAvailability()` / `getDevices()` |

`acquire()` returns a handle or throws `PermissionError`. Native handle methods
surface platform errors directly (promise rejections such as `DOMException`;
geolocation error callbacks with `code`). `storage.hasAccess()` throws
`PermissionError` when no built-in access check exists. Bluetooth
`requestDevice()` requires a secure context and a user gesture.

## Status

```ts
interface CapabilityStatus<TCapability extends Capability = Capability> {
  capability: TCapability;
  reason:
    | 'granted'
    | 'prompt'
    | 'denied'
    | 'unknown'
    | 'unsupported'
    | 'window-required'
    | 'insecure-context'
    | 'permissions-policy-blocked';
  state: 'granted' | 'prompt' | 'denied' | null;
  available: boolean;
  context: 'window' | 'worker' | 'none';
}
```

Precedence: no browser context → `unsupported`; missing API →
`window-required` in a worker for a window-only capability, otherwise
`unsupported`; insecure context → `insecure-context`; Permissions Policy blocked
→ `permissions-policy-blocked`; then browser permission state (`granted`,
`prompt`, `denied`, else `unknown`).

`available` is true for `granted`, `prompt`, and `unknown`; false for the other
reasons. `snapshot()` maps every capability to its status.

## Troubleshooting

| Signal | Action |
| --- | --- |
| `reason: 'denied'` | User must re-enable in site settings; do not retry prompt. |
| `reason: 'insecure-context'` | Serve over HTTPS or localhost. |
| `reason: 'permissions-policy-blocked'` | Update `Permissions-Policy` or iframe `allow`. |
| `reason: 'unsupported'` | Browser/context lacks the API; degrade. |
| `reason: 'window-required'` | Query in worker; acquire and call handle in a window. |
| `reason: 'unknown'` | Browser cannot report state; call handle from a gesture and handle native errors. |
| `reset()` returned `reset: false` | Normal; direct users to browser site settings. |
| Native media `NotAllowedError` | Prompt denied/dismissed; refresh status via `query()`/`watch()`. |
| Native geolocation error | Inspect `error.code` (1 denied, 2 unavailable, 3 timeout); refresh status via `query()`/`watch()`. |
| Storage request denied | Call `handle.requestStorageAccess()` directly in the click task. |

## Do not

- Use `navigator.permissions.query()` directly for cross-browser status.
- Call handle methods that request access in `useEffect` on mount. (`acquire()`
  is passive; storage access may be acquired before the click task.)
- Expect native handle methods to wrap platform errors, or expect the SDK to
  implement capability actions or manage streams/resources.
- Promise a reset control; `permissions.revoke()` is usually unavailable.
- Parse error messages.
