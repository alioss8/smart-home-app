import { describe, expect, it, vi } from 'vitest';
import {
  AutomationEngine,
  DEFAULT_SCENES,
  isSceneActive,
  pendingActions,
  runScene,
  type AutomationRule,
} from './automation';
import { INITIAL_DEVICES, ROOMS } from './fixtures';
import { HomeStore } from './store';
import type { AdapterListener, Device, DeviceAdapter, DeviceCommand, SensorDevice } from './types';

/** Instant, fully controllable adapter: tests push sensor readings by hand. */
class FakeAdapter implements DeviceAdapter {
  readonly mode = 'mock' as const;
  private listeners = new Set<AdapterListener>();
  private devices = new Map(INITIAL_DEVICES.map((d) => [d.id, { ...d } as Device]));
  sent: DeviceCommand[] = [];

  subscribe(listener: AdapterListener) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }
  async connect() {
    this.emit({ type: 'rooms', rooms: ROOMS });
    for (const device of this.devices.values()) this.emit({ type: 'device', device });
    this.emit({ type: 'status', status: 'connected' });
  }
  async disconnect() {}
  async send(command: DeviceCommand) {
    this.sent.push(command);
    const device = this.devices.get(command.deviceId)!;
    const next = { ...device, on: command.on } as Device;
    this.devices.set(next.id, next);
    this.emit({ type: 'device', device: next });
  }
  setTemperature(temperature: number) {
    const sensor = { ...(this.devices.get('living-climate') as SensorDevice), temperature, updatedAt: Date.now() };
    this.devices.set(sensor.id, sensor);
    this.emit({ type: 'device', device: sensor });
  }
  private emit(event: Parameters<AdapterListener>[0]) {
    for (const l of this.listeners) l(event);
  }
}

async function setup() {
  const adapter = new FakeAdapter();
  const store = new HomeStore(adapter);
  await store.start();
  return { adapter, store };
}

const goodNight = DEFAULT_SCENES.find((s) => s.id === 'good-night')!;

describe('scenes', () => {
  it('only switches devices that are not already in the right state', async () => {
    const { adapter, store } = await setup();
    // Initially only the living room light is on, so "good night" changes two devices.
    expect(pendingActions(store.getState(), goodNight.actions)).toHaveLength(2);

    const switched = await runScene(store, goodNight);
    expect(switched).toBe(2);
    expect(adapter.sent.map((c) => c.deviceId).sort()).toEqual(['bedroom-light', 'living-light']);
    expect(isSceneActive(store.getState(), goodNight)).toBe(true);
  });
});

describe('AutomationEngine', () => {
  const rule: AutomationRule = {
    id: 'hot',
    name: 'Sıcak',
    enabled: true,
    when: { sensorId: 'living-climate', metric: 'temperature', op: 'above', value: 23 },
    then: { deviceId: 'kitchen-plug', on: true },
  };

  it('fires once when the condition becomes true, then re-arms after it clears', async () => {
    const { adapter, store } = await setup();
    const fired = vi.fn();
    const engine = new AutomationEngine(store, fired);
    engine.setRules([rule]);
    engine.start();

    adapter.setTemperature(23.5);
    await Promise.resolve();
    expect(fired).toHaveBeenCalledTimes(1);
    expect(store.getState().devices['kitchen-plug']).toMatchObject({ on: true });

    // Still hot: the user turns the plug off by hand and the rule leaves it alone.
    await store.setPower('kitchen-plug', false);
    adapter.setTemperature(24);
    expect(fired).toHaveBeenCalledTimes(1);
    expect(store.getState().devices['kitchen-plug']).toMatchObject({ on: false });

    // Cools down, then heats up again: fires a second time.
    adapter.setTemperature(22);
    adapter.setTemperature(23.2);
    expect(fired).toHaveBeenCalledTimes(2);
    engine.stop();
  });

  it('does not fire when enabled while the condition is already true', async () => {
    const { adapter, store } = await setup();
    adapter.setTemperature(25);
    const fired = vi.fn();
    const engine = new AutomationEngine(store, fired);
    engine.setRules([rule]);
    engine.start();
    adapter.setTemperature(25.5);
    expect(fired).not.toHaveBeenCalled();
    engine.stop();
  });

  it('ignores disabled rules', async () => {
    const { adapter, store } = await setup();
    const fired = vi.fn();
    const engine = new AutomationEngine(store, fired);
    engine.setRules([{ ...rule, enabled: false }]);
    engine.start();
    adapter.setTemperature(22);
    adapter.setTemperature(24);
    expect(fired).not.toHaveBeenCalled();
    engine.stop();
  });
});
