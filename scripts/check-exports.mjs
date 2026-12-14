import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// Resolve through the web app because it depends on both workspace packages.
const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const load = (specifier) => import(pathToFileURL(require.resolve(specifier)).href);

const root = await load('@permissionjs/core');
const client = await load('@permissionjs/core/client');
const camera = await load('@permissionjs/core/camera');
const microphone = await load('@permissionjs/core/microphone');
const geolocation = await load('@permissionjs/core/geolocation');
const notifications = await load('@permissionjs/core/notifications');
const clipboard = await load('@permissionjs/core/clipboard');
const media = await load('@permissionjs/core/media');
const browser = await load('@permissionjs/core/browser');
const constants = await load('@permissionjs/core/constants');
const react = await load('@permissionjs/react');

assert.equal(typeof root.PermissionClient, 'function', 'root: PermissionClient');
assert.equal(typeof root.CameraAccess, 'function', 'root: CameraAccess');
assert.equal(typeof root.MicrophoneAccess, 'function', 'root: MicrophoneAccess');
assert.equal(typeof root.GeolocationAccess, 'function', 'root: GeolocationAccess');
assert.equal(typeof root.NotificationsAccess, 'function', 'root: NotificationsAccess');
assert.equal(typeof root.ClipboardAccess, 'function', 'root: ClipboardAccess');
assert.equal(typeof root.CaptureSession, 'function', 'root: CaptureSession');
assert.equal(typeof root.getBrowserInfo, 'function', 'root: getBrowserInfo');
assert.equal(typeof root.PermissionError, 'function', 'root: PermissionError');
assert.equal(typeof root.ADVICE, 'object', 'root: ADVICE');
assert.equal(root.CAPABILITIES.length, 6, 'root: CAPABILITIES');
assert.equal(root.PERMISSION_STATES.length, 3, 'root: PERMISSION_STATES');

assert.equal(client.PermissionClient, root.PermissionClient, 'client subpath');
assert.equal(camera.CameraAccess, root.CameraAccess, 'camera subpath');
assert.equal(microphone.MicrophoneAccess, root.MicrophoneAccess, 'microphone subpath');
assert.equal(geolocation.GeolocationAccess, root.GeolocationAccess, 'geolocation subpath');
assert.equal(notifications.NotificationsAccess, root.NotificationsAccess, 'notifications subpath');
assert.equal(clipboard.ClipboardAccess, root.ClipboardAccess, 'clipboard subpath');
assert.equal(media.CaptureSession, root.CaptureSession, 'media subpath');
assert.equal(typeof browser.getBrowserInfo, 'function', 'browser subpath');
assert.equal(constants.CAPABILITIES.length, 6, 'constants subpath');

assert.equal(typeof react.PermissionsProvider, 'function', 'react: PermissionsProvider');
assert.equal(typeof react.usePermission, 'function', 'react: usePermission');
assert.equal(typeof react.usePermissionsClient, 'function', 'react: usePermissionsClient');

console.log('package exports ok');
