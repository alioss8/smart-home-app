import { useHome } from '@smart-home/core/react';

const LABELS = {
  idle: 'Bağlı değil',
  connecting: 'Bağlanıyor',
  connected: 'Bağlı',
  error: 'Hata',
} as const;

export function ConnectionBadge() {
  const status = useHome((s) => s.status);
  const mode = useHome((s) => s.mode);

  return (
    <div className="badge" data-status={status} role="status">
      <span className="badge-dot" aria-hidden />
      {LABELS[status]}
      <span className="badge-mode">{mode === 'mock' ? 'Demo verisi' : 'ESP32'}</span>
    </div>
  );
}
