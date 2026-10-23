import type { HomeState } from './store';
import type { Device } from './types';

export function devicesInRoom(state: HomeState, roomId: string): Device[] {
  return state.deviceOrder
    .map((id) => state.devices[id])
    .filter((device): device is Device => device?.roomId === roomId);
}

export function summary(state: HomeState) {
  const devices = state.deviceOrder.map((id) => state.devices[id]).filter((d): d is Device => !!d);
  const switchable = devices.filter((d) => d.kind !== 'sensor');
  const sensors = devices.filter((d) => d.kind === 'sensor');
  const temps = sensors.map((s) => s.temperature).filter((t): t is number => t != null);
  return {
    activeCount: switchable.filter((d) => d.on).length,
    switchableCount: switchable.length,
    averageTemperature: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
  };
}
