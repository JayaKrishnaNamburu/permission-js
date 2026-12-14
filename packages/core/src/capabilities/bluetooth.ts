import { CapabilityAccess } from '../capability';
import { PermissionError } from '../errors';
import type { BluetoothDevice, BluetoothHandle, BluetoothRequestOptions } from '../types';

interface BluetoothLike {
  requestDevice(options?: BluetoothRequestOptions): Promise<BluetoothDevice>;
  getAvailability?(): Promise<boolean>;
  getDevices?(): Promise<BluetoothDevice[]>;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: BluetoothLike;
}

function getBluetooth(): BluetoothLike | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return (navigator as NavigatorWithBluetooth).bluetooth;
}

// Bluetooth is window-only and requestDevice requires a user gesture.
export class BluetoothAccess extends CapabilityAccess<'bluetooth'> {
  readonly capability = 'bluetooth' as const;

  protected isSupported(): boolean {
    return typeof getBluetooth()?.requestDevice === 'function';
  }

  protected createHandle(): BluetoothHandle {
    const bluetooth = getBluetooth();
    if (!bluetooth?.requestDevice) {
      throw new PermissionError({
        capability: 'bluetooth',
        reason: 'unsupported',
      });
    }

    const requestDevice = bluetooth.requestDevice.bind(bluetooth);
    const getAvailability = bluetooth.getAvailability?.bind(bluetooth);
    const getDevices = bluetooth.getDevices?.bind(bluetooth);

    const handle: BluetoothHandle = {
      requestDevice: (options) => requestDevice(options),
    };

    if (getAvailability) {
      handle.getAvailability = () => getAvailability();
    }
    if (getDevices) {
      handle.getDevices = () => getDevices();
    }

    return handle;
  }
}
