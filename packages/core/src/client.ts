import { BluetoothAccess } from './capabilities/bluetooth';
import { CameraAccess } from './capabilities/camera';
import {
  ClipboardAccess,
  type ClipboardReadAccess,
  type ClipboardWriteAccess,
} from './capabilities/clipboard';
import { GeolocationAccess } from './capabilities/geolocation';
import { MicrophoneAccess } from './capabilities/microphone';
import { NotificationsAccess } from './capabilities/notifications';
import { StorageAccess } from './capabilities/storage-access';
import { CAPABILITIES } from './constants';
import { canResetPermission } from './reset';
import type {
  Capability,
  CapabilityHandleMap,
  CapabilityStatus,
  PermissionSnapshot,
  PermissionWatcher,
  ResetResult,
  WatchHandle,
} from './types';

interface CapabilityAccessors {
  camera: CameraAccess;
  microphone: MicrophoneAccess;
  geolocation: GeolocationAccess;
  notifications: NotificationsAccess;
  'clipboard-read': ClipboardReadAccess;
  'clipboard-write': ClipboardWriteAccess;
  'storage-access': StorageAccess;
  bluetooth: BluetoothAccess;
}

export class PermissionClient {
  readonly camera: CameraAccess;
  readonly microphone: MicrophoneAccess;
  readonly geolocation: GeolocationAccess;
  readonly notifications: NotificationsAccess;
  readonly clipboard: ClipboardAccess;
  readonly storageAccess: StorageAccess;
  readonly bluetooth: BluetoothAccess;

  private readonly registry: CapabilityAccessors;

  constructor() {
    this.camera = new CameraAccess();
    this.microphone = new MicrophoneAccess();
    this.geolocation = new GeolocationAccess();
    this.notifications = new NotificationsAccess();
    this.clipboard = new ClipboardAccess();
    this.storageAccess = new StorageAccess();
    this.bluetooth = new BluetoothAccess();

    this.registry = {
      camera: this.camera,
      microphone: this.microphone,
      geolocation: this.geolocation,
      notifications: this.notifications,
      'clipboard-read': this.clipboard.read,
      'clipboard-write': this.clipboard.write,
      'storage-access': this.storageAccess,
      bluetooth: this.bluetooth,
    };
  }

  query<K extends Capability>(capability: K): Promise<CapabilityStatus<K>> {
    return this.registry[capability].query() as Promise<CapabilityStatus<K>>;
  }

  async snapshot(): Promise<PermissionSnapshot> {
    const entries = await Promise.all(
      CAPABILITIES.map(async (capability) => {
        const status = await this.query(capability);
        return [capability, status] as const;
      }),
    );

    return Object.fromEntries(entries) as PermissionSnapshot;
  }

  watch<K extends Capability>(capability: K, listener: PermissionWatcher<K>): WatchHandle {
    return this.registry[capability].watch(listener as PermissionWatcher);
  }

  async isAvailable<K extends Capability>(capability: K): Promise<boolean> {
    return (await this.query(capability)).available;
  }

  acquire<K extends Capability>(capability: K): Promise<CapabilityHandleMap[K]> {
    return this.registry[capability].acquire() as Promise<CapabilityHandleMap[K]>;
  }

  canReset(): boolean {
    return canResetPermission();
  }

  reset<K extends Capability>(capability: K): Promise<ResetResult<K>> {
    return this.registry[capability].reset() as Promise<ResetResult<K>>;
  }
}

export { BluetoothAccess } from './capabilities/bluetooth';
export { CameraAccess } from './capabilities/camera';
export {
  ClipboardAccess,
  ClipboardReadAccess,
  ClipboardWriteAccess,
} from './capabilities/clipboard';
export { GeolocationAccess } from './capabilities/geolocation';
export { MicrophoneAccess } from './capabilities/microphone';
export { NotificationsAccess } from './capabilities/notifications';
export { StorageAccess } from './capabilities/storage-access';
export { CapabilityAccess } from './capability';
export { CAPABILITIES, isCapability, PERMISSION_STATES } from './constants';
export { PermissionError } from './errors';
export type {
  BluetoothCharacteristicProperties,
  BluetoothDataFilter,
  BluetoothDescriptorUUID,
  BluetoothDevice,
  BluetoothHandle,
  BluetoothLEScanFilter,
  BluetoothManufacturerDataFilter,
  BluetoothRemoteGATTCharacteristic,
  BluetoothRemoteGATTDescriptor,
  BluetoothRemoteGATTServer,
  BluetoothRemoteGATTService,
  BluetoothRequestOptions,
  BluetoothServiceDataFilter,
  BluetoothServiceUUID,
  CameraHandle,
  CameraOptions,
  Capability,
  CapabilityHandle,
  CapabilityHandleMap,
  CapabilityStatus,
  ClipboardReadHandle,
  ClipboardWriteHandle,
  GeolocationHandle,
  MicrophoneHandle,
  MicrophoneOptions,
  NotificationsHandle,
  PermissionErrorOptions,
  PermissionReason,
  PermissionSnapshot,
  PermissionState,
  PermissionWatcher,
  ResetResult,
  RuntimeContext,
  StorageAccessHandle,
  WatchHandle,
} from './types';
