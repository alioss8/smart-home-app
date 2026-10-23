import type { SwitchableDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';

const ICONS = { light: '💡', plug: '🔌' } as const;

export function SwitchCard({ device }: { device: SwitchableDevice }) {
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={device.on}
      aria-busy={pending}
      className="card switch-card"
      data-on={device.on}
      disabled={!device.online}
      onClick={() => store.setPower(device.id, !device.on)}
    >
      <span className="card-icon" aria-hidden>
        {ICONS[device.kind]}
      </span>
      <span className="card-name">{device.name}</span>
      <span className="card-meta">
        {pending ? <span className="spinner" aria-label="Gönderiliyor" /> : device.on ? 'Açık' : 'Kapalı'}
      </span>
      <span className="toggle" aria-hidden>
        <span className="toggle-thumb" />
      </span>
    </button>
  );
}
