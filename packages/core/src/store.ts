import type {
  AdapterEvent,
  ConnectionStatus,
  Device,
  DeviceAdapter,
  Room,
  SensorReading,
} from './types';

export interface HomeState {
  mode: DeviceAdapter['mode'];
  status: ConnectionStatus;
  error: string | null;
  rooms: Room[];
  /** Insertion-ordered, so lists stay stable as updates arrive. */
  devices: Record<string, Device>;
  deviceOrder: string[];
  /** Device ids with a command in flight; the UI shows a spinner for these. */
  pending: Record<string, true>;
  /** Recent sensor readings per sensor id, oldest first. */
  history: Record<string, SensorReading[]>;
}

export interface HomeStoreOptions {
  historySize?: number;
}

type Listener = () => void;

/**
 * Framework-agnostic state container. Applies commands optimistically and
 * rolls them back if the adapter rejects, so the UI feels instant even over a
 * slow broker.
 */
export class HomeStore {
  private state: HomeState;
  private listeners = new Set<Listener>();
  private unsubscribeAdapter: (() => void) | null = null;
  private readonly historySize: number;

  constructor(
    private adapter: DeviceAdapter,
    options: HomeStoreOptions = {},
  ) {
    this.historySize = options.historySize ?? 40;
    this.state = emptyState(adapter.mode);
  }

  getState = () => this.state;

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async start() {
    this.unsubscribeAdapter?.();
    this.unsubscribeAdapter = this.adapter.subscribe((event) => this.handle(event));
    try {
      await this.adapter.connect();
    } catch (error) {
      this.set({ status: 'error', error: messageOf(error) });
    }
  }

  async stop() {
    this.unsubscribeAdapter?.();
    this.unsubscribeAdapter = null;
    await this.adapter.disconnect();
    this.set({ status: 'idle' });
  }

  /**
   * Drop the connection and open it again, reloading rooms and devices.
   * Used for pull-to-refresh and the "reconnect" button. Devices already on
   * screen stay visible while the new connection is made.
   */
  async refresh() {
    await this.stop();
    this.set({ error: null });
    await this.start();
  }

  /** Swap mock <-> real at runtime without the UI noticing. */
  async setAdapter(adapter: DeviceAdapter) {
    await this.stop();
    this.adapter = adapter;
    this.state = emptyState(adapter.mode);
    this.notify();
    await this.start();
  }

  async setPower(deviceId: string, on: boolean) {
    const device = this.state.devices[deviceId];
    if (!device || device.kind === 'sensor' || this.state.pending[deviceId]) return;

    const previous = device;
    this.set({
      devices: { ...this.state.devices, [deviceId]: { ...device, on } },
      pending: { ...this.state.pending, [deviceId]: true },
      error: null,
    });

    try {
      await this.adapter.send({ type: 'setPower', deviceId, on });
    } catch (error) {
      this.set({
        devices: { ...this.state.devices, [deviceId]: previous },
        error: messageOf(error),
      });
    } finally {
      const { [deviceId]: _, ...pending } = this.state.pending;
      this.set({ pending });
    }
  }

  async setRoomPower(roomId: string, on: boolean) {
    const ids = this.state.deviceOrder.filter((id) => {
      const device = this.state.devices[id];
      return device && device.roomId === roomId && device.kind !== 'sensor';
    });
    await Promise.all(ids.map((id) => this.setPower(id, on)));
  }

  dismissError() {
    this.set({ error: null });
  }

  private handle(event: AdapterEvent) {
    switch (event.type) {
      case 'status':
        this.set({ status: event.status, error: event.error ?? this.state.error });
        return;
      case 'rooms':
        this.set({ rooms: event.rooms });
        return;
      case 'device': {
        const { device } = event;
        const isNew = !(device.id in this.state.devices);
        // A command in flight owns the optimistic value until it settles.
        const merged =
          this.state.pending[device.id] && device.kind !== 'sensor'
            ? { ...device, on: (this.state.devices[device.id] as typeof device).on }
            : device;
        this.set({
          devices: { ...this.state.devices, [device.id]: merged },
          deviceOrder: isNew ? [...this.state.deviceOrder, device.id] : this.state.deviceOrder,
          history:
            device.kind === 'sensor' && device.temperature != null && device.humidity != null
              ? {
                  ...this.state.history,
                  [device.id]: [
                    ...(this.state.history[device.id] ?? []),
                    { at: device.updatedAt ?? Date.now(), temperature: device.temperature, humidity: device.humidity },
                  ].slice(-this.historySize),
                }
              : this.state.history,
        });
        return;
      }
    }
  }

  private set(patch: Partial<HomeState>) {
    this.state = { ...this.state, ...patch };
    this.notify();
  }

  private notify() {
    for (const listener of this.listeners) listener();
  }
}

function emptyState(mode: DeviceAdapter['mode']): HomeState {
  return { mode, status: 'idle', error: null, rooms: [], devices: {}, deviceOrder: [], pending: {}, history: {} };
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
