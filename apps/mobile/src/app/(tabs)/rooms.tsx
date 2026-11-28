import { StyleSheet, Text, View } from 'react-native';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { RoomSection } from '../../components/RoomSection';
import { Screen } from '../../components/Screen';
import { SkeletonBlock, SkeletonGrid } from '../../components/Skeleton';
import { useT } from '../../i18n';
import { useTheme } from '../../theme';

export default function RoomsTab() {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const rooms = useHome((s) => s.rooms);

  return (
    <Screen title={t.rooms.title} onRefresh={() => store.refresh()}>
      <Text style={[styles.hint, { color: theme.muted }]}>{t.rooms.hint}</Text>
      {rooms.length === 0
        ? [0, 1].map((i) => (
            <View key={i} style={styles.skeletonRoom}>
              <SkeletonBlock width={120} height={18} />
              <SkeletonGrid count={2} />
            </View>
          ))
        : rooms.map((room) => <RoomSection key={room.id} room={room} />)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -12, marginBottom: 20 },
  skeletonRoom: { gap: 12, marginBottom: 24 },
});
