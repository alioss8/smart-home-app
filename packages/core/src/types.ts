export interface Room {
  id: string;
  name: string;
}

interface BaseDevice {
  id: string;
  name: string;
  roomId: string;
  online: boolean;
}

/** An LED on the ESP32 standing in for a ceiling light. */
export interface LightDevice extends BaseDevice {
  kind: 'light';
  on: boolean;
}

/** A relay channel on the ESP32 standing in for a smart plug. */
export interface PlugDevice extends BaseDevice {
  kind: 'plug';
  on: boolean;
}

/** A DHT22 temperature / humidity sensor. */
export interface SensorDevice extends BaseDevice {
  kind: 'sensor';
  temperature: number | null;
  humidity: number | null;
  updatedAt: number | null;
}

export type Device = LightDevice | PlugDevice | SensorDevice;
export type SwitchableDevice = LightDevice | PlugDevice;
export type DeviceKind = Device['kind'];

export function isSwitchable(device: Device): device is SwitchableDevice {
  return device.kind === 'light' || device.kind === 'plug';
}

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

export type DeviceCommand = { type: 'setPower'; deviceId: string; on: boolean };

export type AdapterEvent =
  | { type: 'status'; status: ConnectionStatus; error?: string }
  | { type: 'rooms'; rooms: Room[] }
  | { type: 'device'; device: Device };

export type AdapterListener = (event: AdapterEvent) => void;

/**
 * The single seam between the UI and the outside world. The mock and the real
 * (MQTT) implementations both satisfy it, so screens never know which one is
 * running.
 */
export interface DeviceAdapter {
  readonly mode: AdapterMode;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  /** Resolves once the device has accepted the command, rejects otherwise. */
  send(command: DeviceCommand): Promise<void>;
  subscribe(listener: AdapterListener): () => void;
}

export type AdapterMode = 'mock' | 'mqtt';

export interface SensorReading {
  at: number;
  temperature: number;
  humidity: number;
}
