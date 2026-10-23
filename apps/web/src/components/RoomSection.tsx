import { devicesInRoom, type Room } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { SensorCard } from './SensorCard';
import { SwitchCard } from './SwitchCard';

export function RoomSection({ room }: { room: Room }) {
  const store = useHomeStore();
  const devices = useHome((s) => devicesInRoom(s, room.id));
  const switchable = devices.filter((d) => d.kind !== 'sensor');
  const anyOn = switchable.some((d) => d.on);

  return (
    <section className="room" aria-labelledby={`room-${room.id}`}>
      <div className="room-header">
        <h2 id={`room-${room.id}`}>{room.name}</h2>
        {switchable.length > 1 && (
          <button type="button" className="link-button" onClick={() => store.setRoomPower(room.id, !anyOn)}>
            {anyOn ? 'Hepsini kapat' : 'Hepsini aç'}
          </button>
        )}
      </div>
      <div className="grid">
        {devices.map((device) =>
          device.kind === 'sensor' ? (
            <SensorCard key={device.id} device={device} />
          ) : (
            <SwitchCard key={device.id} device={device} />
          ),
        )}
      </div>
    </section>
  );
}
