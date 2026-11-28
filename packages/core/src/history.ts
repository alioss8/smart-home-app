import type { SensorReading } from './types';

export type SensorMetric = 'temperature' | 'humidity';

export interface HistoryStats {
  min: number;
  max: number;
  average: number;
  latest: number;
  /** Latest reading minus the first one in the window. */
  change: number;
}

/** Summary numbers for one metric over a window of readings, or null when empty. */
export function historyStats(readings: readonly SensorReading[], metric: SensorMetric): HistoryStats | null {
  if (readings.length === 0) return null;
  const values = readings.map((r) => r[metric]);
  const first = values[0]!;
  const latest = values[values.length - 1]!;
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    average: values.reduce((sum, v) => sum + v, 0) / values.length,
    latest,
    change: latest - first,
  };
}

/**
 * Maps each reading to a 0..1 height for drawing. A flat series sits in the
 * middle instead of collapsing to zero, and `minSpan` keeps tiny sensor noise
 * from looking like a dramatic swing.
 */
export function normalizeSeries(values: readonly number[], minSpan = 1): number[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, minSpan);
  const floor = (min + max) / 2 - span / 2;
  return values.map((v) => (v - floor) / span);
}
