import type { SensorDevice, SensorReading } from '@smart-home/core';
import { useHome } from '@smart-home/core/react';

const EMPTY: SensorReading[] = [];

export function SensorCard({ device }: { device: SensorDevice }) {
  const history = useHome((s) => s.history[device.id] ?? EMPTY);

  return (
    <div className="card sensor-card">
      <span className="card-icon" aria-hidden>
        🌡️
      </span>
      <span className="card-name">{device.name}</span>
      <div className="sensor-values">
        <span className="sensor-temp">{device.temperature?.toFixed(1) ?? '—'}°C</span>
        <span className="muted">Nem %{device.humidity?.toFixed(0) ?? '—'}</span>
      </div>
      <Sparkline values={history.map((r) => r.temperature)} label={`${device.name} sıcaklık geçmişi`} />
    </div>
  );
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return <div className="sparkline" />;
  const width = 200;
  const height = 40;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * width},${height - 4 - ((v - min) / span) * (height - 8)}`)
    .join(' ');

  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
