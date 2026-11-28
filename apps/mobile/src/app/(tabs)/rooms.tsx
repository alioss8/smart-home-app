import { ActivityIndicator, Text } from 'react-native';
import { useHome } from '@smart-home/core/react';
import { RoomSection } from '../../components/RoomSection';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../theme';

export default function RoomsTab() {
  const { theme } = useTheme();
  const rooms = useHome((s) => s.rooms);

  return (
    <Screen title="Odalar">
      <Text style={{ color: theme.muted, marginTop: -12, marginBottom: 20 }}>
        Açıp kapatmak için dokun, ayrıntı için basılı tut.
      </Text>
      {rooms.length === 0 ? (
        <ActivityIndicator color={theme.muted} style={{ marginTop: 32 }} />
      ) : (
        rooms.map((room) => <RoomSection key={room.id} room={room} />)
      )}
    </Screen>
  );
}
