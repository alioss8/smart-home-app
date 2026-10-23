import { INITIAL_DEVICES, ROOMS } from '../fixtures';
import type { AdapterListener, Device, DeviceAdapter, DeviceCommand, SensorDevice } from '../types';

export interface MockAdapterOptions {
  /** Simulated network round trip in ms. */
  latencyMs?: number;
  /** Probability (0..1) that a command fails, to exercise rollback in the UI. */
  failureRate?: number;
  /** How often the fake DHT22 publishes a new reading. */
  sensorIntervalMs?: number;
  random?: () => number;
}

/** A fake ESP32: behaves like the real device, including latency and noise. */
export class MockAdapter implements DeviceAdapter {
  readonly mode = 'mock' as const;

  private devices = new Map<string, Device>();
  private listeners = new Set<AdapterListener>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly latencyMs: number;
  private readonly failureRate: number;
  private readonly sensorIntervalMs: number;
  private readonly random: () => number;

  constructor(options: MockAdapterOptions = {}) {
    this.latencyMs = options.latencyMs ?? 350;
    this.failureRate = options.failureRate ?? 0;
    this.sensorIntervalMs = options.sensorIntervalMs ?? 3000;
    this.random = options.random ?? Math.random;
    for (const device of INITIAL_DEVICES) this.devices.set(device.id, { ...device });
  }

  subscribe(listener: AdapterListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async connect() {
    this.emit({ type: 'status', status: 'connecting' });
    await this.delay();
    this.emit({ type: 'rooms', rooms: ROOMS });
    for (const device of this.devices.values()) this.emit({ type: 'device', device });
    this.emit({ type: 'status', status: 'connected' });
    this.timer = setInterval(() => this.tickSensors(), this.sensorIntervalMs);
  }

  async disconnect() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.emit({ type: 'status', status: 'idle' });
  }

  async send(command: DeviceCommand) {
    await this.delay();
    const device = this.devices.get(command.deviceId);
    if (!device) throw new Error(`Bilinmeyen cihaz: ${command.deviceId}`);
    if (device.kind === 'sensor') throw new Error(`${device.name} açılıp kapatılamaz`);
    if (this.random() < this.failureRate) throw new Error(`${device.name} yanıt vermedi`);

    const next = { ...device, on: command.on };
    this.devices.set(next.id, next);
    this.emit({ type: 'device', device: next });
  }

  private tickSensors() {
    for (const device of this.devices.values()) {
      if (device.kind !== 'sensor') continue;
      const next: SensorDevice = {
        ...device,
        temperature: round(clamp((device.temperature ?? 22) + (this.random() - 0.5) * 0.4, 18, 28)),
        humidity: round(clamp((device.humidity ?? 45) + (this.random() - 0.5) * 1.5, 30, 70)),
        updatedAt: Date.now(),
      };
      this.devices.set(next.id, next);
      this.emit({ type: 'device', device: next });
    }
  }

  private emit(event: Parameters<AdapterListener>[0]) {
    for (const listener of this.listeners) listener(event);
  }

  private delay() {
    return new Promise<void>((resolve) => setTimeout(resolve, this.latencyMs));
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10) / 10;
