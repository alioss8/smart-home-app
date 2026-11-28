import { Pressable, StyleSheet, Text, View } from 'react-native';
import { devicesInRoom, type Room } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { SensorCard } from './SensorCard';
import { SwitchCard } from './SwitchCard';

type Props = { room: Room };

export function RoomSection({ room }: Props) {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const devices = useHome((s) => devicesInRoom(s, room.id));
  const switchable = devices.filter((d) => d.kind !== 'sensor');
  const anyOn = switchable.some((d) => d.on);

  return (
    <View style={styles.room}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{room.name}</Text>
        {switchable.length > 1 && (
          <Pressable onPress={() => store.setRoomPower(room.id, !anyOn)} hitSlop={8}>
            <Text style={{ color: theme.muted }}>{anyOn ? t.rooms.allOff : t.rooms.allOn}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.grid}>
        {devices.map((device) =>
          device.kind === 'sensor' ? (
            <SensorCard key={device.id} device={device} />
          ) : (
            <SwitchCard key={device.id} device={device} />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { marginBottom: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
