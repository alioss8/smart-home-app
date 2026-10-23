import { summary } from '@smart-home/core';
import { useHome } from '@smart-home/core/react';
import { ConnectionBadge } from './components/ConnectionBadge';
import { ErrorToast } from './components/ErrorToast';
import { RoomSection } from './components/RoomSection';
import { StatTile } from './components/StatTile';

export function App() {
  const rooms = useHome((s) => s.rooms);
  const status = useHome((s) => s.status);
  const stats = useHome(summary);

  return (
    <div className="page">
      <header className="header">
        <div>
          <p className="eyebrow">Akıllı Ev</p>
          <h1>Evim</h1>
        </div>
        <ConnectionBadge />
      </header>

      <section className="stats" aria-label="Özet">
        <StatTile label="Açık cihaz" value={`${stats.activeCount} / ${stats.switchableCount}`} />
        <StatTile
          label="Ortalama sıcaklık"
          value={stats.averageTemperature == null ? '—' : `${stats.averageTemperature.toFixed(1)}°C`}
        />
        <StatTile label="Oda" value={String(rooms.length)} />
      </section>

      {status === 'connecting' && rooms.length === 0 ? (
        <p className="muted">Cihazlara bağlanılıyor…</p>
      ) : (
        rooms.map((room) => <RoomSection key={room.id} room={room} />)
      )}

      <ErrorToast />
    </div>
  );
}
