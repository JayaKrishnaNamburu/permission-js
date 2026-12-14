import type { Capability, PermissionState } from './constants';
import type { RuntimeContext } from './runtime';

export type { Capability, PermissionState } from './constants';
export type { RuntimeContext } from './runtime';

export type PermissionReason =
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'unknown'
  | 'unsupported'
  | 'window-required'
  | 'insecure-context'
  | 'permissions-policy-blocked';

export interface CapabilityStatus<TCapability extends Capability = Capability> {
  readonly capability: TCapability;
  readonly reason: PermissionReason;
  readonly state: PermissionState | null;
  readonly available: boolean;
  readonly context: RuntimeContext;
}

export interface CameraOptions {
  video?: boolean | MediaTrackConstraints;
}

export interface MicrophoneOptions {
  audio?: boolean | MediaTrackConstraints;
}

export interface CameraHandle {
  getUserMedia(options?: CameraOptions): Promise<MediaStream>;
}

export interface MicrophoneHandle {
  getUserMedia(options?: MicrophoneOptions): Promise<MediaStream>;
}

export interface GeolocationHandle {
  getCurrentPosition(
    success: PositionCallback,
    error?: PositionErrorCallback | null,
    options?: PositionOptions,
  ): void;
  watchPosition(
    success: PositionCallback,
    error?: PositionErrorCallback | null,
    options?: PositionOptions,
  ): number;
  clearWatch(watchId: number): void;
}

export interface NotificationsHandle {
  readonly permission: NotificationPermission;
  requestPermission(): Promise<NotificationPermission>;
  create(title: string, options?: NotificationOptions): Notification;
}

export interface ClipboardReadHandle {
  readText(): Promise<string>;
}

export interface ClipboardWriteHandle {
  writeText(text: string): Promise<void>;
}

export interface StorageAccessHandle {
  requestStorageAccess(): Promise<void>;
  hasAccess(): Promise<boolean>;
}

export type BluetoothServiceUUID = number | string;
export type BluetoothDescriptorUUID = number | string;

export interface BluetoothDataFilter {
  readonly dataPrefix?: BufferSource;
  readonly mask?: BufferSource;
}

export interface BluetoothManufacturerDataFilter extends BluetoothDataFilter {
  companyIdentifier: number;
}

export interface BluetoothServiceDataFilter extends BluetoothDataFilter {
  service: BluetoothServiceUUID;
}

export interface BluetoothLEScanFilter {
  readonly name?: string;
  readonly namePrefix?: string;
  readonly services?: BluetoothServiceUUID[];
  readonly manufacturerData?: BluetoothManufacturerDataFilter[];
  readonly serviceData?: BluetoothServiceDataFilter[];
}

export type BluetoothRequestOptions =
  | {
      filters: BluetoothLEScanFilter[];
      optionalServices?: BluetoothServiceUUID[];
      optionalManufacturerData?: number[];
    }
  | {
      acceptAllDevices: boolean;
      optionalServices?: BluetoothServiceUUID[];
      optionalManufacturerData?: number[];
    };

export interface BluetoothCharacteristicProperties {
  readonly broadcast: boolean;
  readonly read: boolean;
  readonly writeWithoutResponse: boolean;
  readonly write: boolean;
  readonly notify: boolean;
  readonly indicate: boolean;
  readonly authenticatedSignedWrites: boolean;
  readonly reliableWrite: boolean;
  readonly writableAuxiliaries: boolean;
}

export interface BluetoothRemoteGATTDescriptor {
  readonly characteristic: BluetoothRemoteGATTCharacteristic;
  readonly uuid: string;
  readonly value?: DataView;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
}

export interface BluetoothRemoteGATTCharacteristic extends EventTarget {
  readonly service: BluetoothRemoteGATTService;
  readonly uuid: string;
  readonly properties: BluetoothCharacteristicProperties;
  readonly value?: DataView;
  getDescriptor(descriptor: BluetoothDescriptorUUID): Promise<BluetoothRemoteGATTDescriptor>;
  getDescriptors(descriptor?: BluetoothDescriptorUUID): Promise<BluetoothRemoteGATTDescriptor[]>;
  readValue(): Promise<DataView>;
  writeValue(value: BufferSource): Promise<void>;
  writeValueWithResponse?(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
  stopNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
}

export interface BluetoothRemoteGATTService extends EventTarget {
  readonly device: BluetoothDevice;
  readonly uuid: string;
  readonly isPrimary: boolean;
  getCharacteristic(
    characteristic: BluetoothServiceUUID,
  ): Promise<BluetoothRemoteGATTCharacteristic>;
  getCharacteristics(
    characteristic?: BluetoothServiceUUID,
  ): Promise<BluetoothRemoteGATTCharacteristic[]>;
  getIncludedService(service: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService>;
  getIncludedServices(service?: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService[]>;
}

export interface BluetoothRemoteGATTServer {
  readonly device: BluetoothDevice;
  readonly connected: boolean;
  connect(): Promise<BluetoothRemoteGATTServer>;
  disconnect(): void;
  getPrimaryService(service: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService>;
  getPrimaryServices(service?: BluetoothServiceUUID): Promise<BluetoothRemoteGATTService[]>;
}

export interface BluetoothDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: BluetoothRemoteGATTServer;
  forget?(): Promise<void>;
  watchAdvertisements?(options?: { signal?: AbortSignal }): Promise<void>;
}

export interface BluetoothHandle {
  requestDevice(options?: BluetoothRequestOptions): Promise<BluetoothDevice>;
  getAvailability?(): Promise<boolean>;
  getDevices?(): Promise<BluetoothDevice[]>;
}

export interface CapabilityHandleMap {
  camera: CameraHandle;
  microphone: MicrophoneHandle;
  geolocation: GeolocationHandle;
  notifications: NotificationsHandle;
  'clipboard-read': ClipboardReadHandle;
  'clipboard-write': ClipboardWriteHandle;
  'storage-access': StorageAccessHandle;
  bluetooth: BluetoothHandle;
}

export type CapabilityHandle<TCapability extends Capability> = CapabilityHandleMap[TCapability];

export interface WatchHandle {
  stop(): void;
}

export type PermissionSnapshot = {
  readonly [K in Capability]: CapabilityStatus<K>;
};

export interface ResetResult<TCapability extends Capability = Capability> {
  reset: boolean;
  status: CapabilityStatus<TCapability>;
}

export type PermissionWatcher<TCapability extends Capability = Capability> = (
  status: CapabilityStatus<TCapability>,
) => void;

export interface PermissionErrorOptions {
  capability: Capability;
  reason: PermissionReason;
  state?: PermissionState | null;
  message?: string;
  cause?: unknown;
}
