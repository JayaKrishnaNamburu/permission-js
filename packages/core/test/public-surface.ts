import { getBrowserInfo as getBrowserInfoFromBrowser } from '../src/browser';
import { CameraAccess as CameraFromSubpath } from '../src/capabilities/camera';
import { ClipboardAccess as ClipboardFromSubpath } from '../src/capabilities/clipboard';
import { GeolocationAccess as GeolocationFromSubpath } from '../src/capabilities/geolocation';
import { CaptureSession as CaptureSessionFromSubpath } from '../src/capabilities/media';
import { MicrophoneAccess as MicrophoneFromSubpath } from '../src/capabilities/microphone';
import { NotificationsAccess as NotificationsFromSubpath } from '../src/capabilities/notifications';
import type {
  Advice,
  BrowserInfo,
  BrowserName,
  BrowserOS,
  CameraOptions,
  Capability,
  CapabilityDiagnostic,
  ClipboardOperation,
  GeolocationOptions,
  MicrophoneOptions,
  NotificationPermissionResult,
  PermissionErrorName,
  PermissionSnapshot,
  PermissionState,
  PermissionWatcher,
  PolicyDiagnostic,
  ResetResult,
  WatchHandle,
} from '../src/client';
import {
  ADVICE,
  CAPABILITIES,
  CameraAccess,
  CaptureSession,
  ClipboardAccess,
  GeolocationAccess,
  getBrowserInfo,
  isCapability,
  MicrophoneAccess,
  NotificationsAccess,
  PERMISSION_STATES,
  PermissionClient,
  PermissionError,
} from '../src/client';
import { CAPABILITIES as CAPABILITIES_FROM_CONSTANTS } from '../src/constants';

/**
 * Compile-only fixture. If any documented public export disappears, this file
 * fails typecheck. It intentionally references every root and subpath export.
 */
export function assertPublicSurface(
  client: PermissionClient,
  diagnostic: CapabilityDiagnostic,
  snapshot: PermissionSnapshot,
  reset: ResetResult,
  info: BrowserInfo | null,
  state: PermissionState | null,
  capability: Capability,
  watcher: PermissionWatcher,
  handle: WatchHandle,
  error: PermissionError,
  advice: Advice,
  policy: PolicyDiagnostic,
  cameraOptions: CameraOptions,
  microphoneOptions: MicrophoneOptions,
  geolocationOptions: GeolocationOptions,
  notificationResult: NotificationPermissionResult,
  errorName: PermissionErrorName,
  clipboardOperation: ClipboardOperation,
  browserName: BrowserName,
  browserOS: BrowserOS,
): void {
  const exportedValues = [
    ADVICE,
    CAPABILITIES,
    PERMISSION_STATES,
    CameraAccess,
    CaptureSession,
    ClipboardAccess,
    GeolocationAccess,
    MicrophoneAccess,
    NotificationsAccess,
    PermissionClient,
    PermissionError,
    getBrowserInfo,
    isCapability,
    CameraFromSubpath,
    CaptureSessionFromSubpath,
    ClipboardFromSubpath,
    GeolocationFromSubpath,
    MicrophoneFromSubpath,
    NotificationsFromSubpath,
    getBrowserInfoFromBrowser,
    CAPABILITIES_FROM_CONSTANTS,
  ];

  void exportedValues;
  void client;
  void diagnostic;
  void snapshot;
  void reset;
  void info;
  void state;
  void capability;
  void watcher;
  void handle;
  void error;
  void advice;
  void policy;
  void cameraOptions;
  void microphoneOptions;
  void geolocationOptions;
  void notificationResult;
  void errorName;
  void clipboardOperation;
  void browserName;
  void browserOS;
}
