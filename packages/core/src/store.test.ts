import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockAdapter } from './adapters/mock';
import { HomeStore } from './store';
import { devicesInRoom, summary } from './selectors';

describe('HomeStore with MockAdapter', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function connected(options: ConstructorParameters<typeof MockAdapter>[0] = {}) {
    const store = new HomeStore(new MockAdapter({ latencyMs: 100, ...options }));
    const started = store.start();
    await vi.advanceTimersByTimeAsync(100);
    await started;
    return store;
  }

  it('loads rooms and devices on connect', async () => {
    const store = await connected();
    const state = store.getState();
    expect(state.status).toBe('connected');
    expect(state.rooms.map((r) => r.id)).toEqual(['living-room', 'kitchen', 'bedroom']);
    expect(devicesInRoom(state, 'kitchen').map((d) => d.id)).toEqual(['kitchen-light', 'kitchen-plug']);
  });

  it('applies power changes optimistically and clears pending on success', async () => {
    const store = await connected();
    const done = store.setPower('kitchen-light', true);

    expect(store.getState().devices['kitchen-light']).toMatchObject({ on: true });
    expect(store.getState().pending['kitchen-light']).toBe(true);

    await vi.advanceTimersByTimeAsync(100);
    await done;
    expect(store.getState().pending['kitchen-light']).toBeUndefined();
    expect(store.getState().devices['kitchen-light']).toMatchObject({ on: true });
    expect(summary(store.getState()).activeCount).toBe(2);
  });

  it('rolls back and reports an error when the device rejects', async () => {
    const store = await connected({ failureRate: 1 });
    const done = store.setPower('kitchen-plug', true);
    expect(store.getState().devices['kitchen-plug']).toMatchObject({ on: true });

    await vi.advanceTimersByTimeAsync(100);
    await done;
    expect(store.getState().devices['kitchen-plug']).toMatchObject({ on: false });
    expect(store.getState().error).toMatch(/yanıt vermedi/);
  });

  it('records sensor history', async () => {
    const store = await connected({ sensorIntervalMs: 1000 });
    await vi.advanceTimersByTimeAsync(3000);
    // One reading from the initial snapshot plus three ticks.
    expect(store.getState().history['living-climate']).toHaveLength(4);
  });

  it('refresh reconnects and keeps devices on screen meanwhile', async () => {
    const store = await connected();
    await store.stop();
    expect(store.getState().status).toBe('idle');

    const refreshing = store.refresh();
    await vi.advanceTimersByTimeAsync(0);
    expect(store.getState().status).toBe('connecting');
    expect(store.getState().deviceOrder.length).toBeGreaterThan(0);

    await vi.advanceTimersByTimeAsync(100);
    await refreshing;
    expect(store.getState().status).toBe('connected');
    expect(store.getState().error).toBeNull();
  });
});
