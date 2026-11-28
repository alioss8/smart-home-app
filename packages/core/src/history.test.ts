import { describe, expect, it } from 'vitest';
import { historyStats, normalizeSeries } from './history';
import type { SensorReading } from './types';

const reading = (temperature: number, humidity: number, at = 0): SensorReading => ({ at, temperature, humidity });

describe('historyStats', () => {
  it('returns null for an empty window', () => {
    expect(historyStats([], 'temperature')).toBeNull();
  });

  it('summarises the chosen metric', () => {
    const readings = [reading(20, 40), reading(23, 50), reading(22, 45)];
    expect(historyStats(readings, 'temperature')).toEqual({ min: 20, max: 23, average: 65 / 3, latest: 22, change: 2 });
    expect(historyStats(readings, 'humidity')?.max).toBe(50);
  });
});

describe('normalizeSeries', () => {
  it('maps min to 0 and max to 1 when the span is wide enough', () => {
    expect(normalizeSeries([10, 15, 20])).toEqual([0, 0.5, 1]);
  });

  it('centres a flat series instead of dropping it to zero', () => {
    expect(normalizeSeries([22, 22, 22])).toEqual([0.5, 0.5, 0.5]);
  });

  it('uses minSpan so small noise stays small', () => {
    const heights = normalizeSeries([22, 22.2], 2);
    expect(heights[1]! - heights[0]!).toBeCloseTo(0.1);
  });
});
