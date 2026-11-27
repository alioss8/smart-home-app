import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { summary, type ConnectionStatus } from '@smart-home/core';
import { useHome } from '@smart-home/core/react';
import { useTheme, type ThemeMode } from './theme';
import { ErrorToast } from './components/ErrorToast';
import { RoomSection } from './components/RoomSection';
import { Stat } from './components/Stat';

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  idle: 'Bağlı değil',
  connecting: 'Bağlanıyor',
  connected: 'Bağlı',
  error: 'Hata',
};

const NEXT_MODE: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const MODE_LABELS: Record<ThemeMode, string> = { system: 'Otomatik', light: 'Açık', dark: 'Koyu' };

export function HomeScreen() {
  const { theme, mode: themeMode, setMode } = useTheme();
  const rooms = useHome((s) => s.rooms);
  const status = useHome((s) => s.status);
  const mode = useHome((s) => s.mode);
  const stats = useHome(summary);

  const dotColor = { idle: theme.muted, connecting: theme.warn, connected: theme.ok, error: theme.danger }[status];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.eyebrowRow}>
          <Text style={[styles.eyebrow, { color: theme.muted }]}>Akıllı Ev</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tema: ${MODE_LABELS[themeMode]}`}
            onPress={() => setMode(NEXT_MODE[themeMode])}
            hitSlop={8}
          >
            <Text style={{ color: theme.muted }}>Tema: {MODE_LABELS[themeMode]}</Text>
          </Pressable>
        </View>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]}>Evim</Text>
          <View style={[styles.badge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={{ color: theme.text }}>{STATUS_LABELS[status]}</Text>
            <Text style={{ color: theme.muted }}> · {mode === 'mock' ? 'Demo' : 'ESP32'}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Açık cihaz" value={`${stats.activeCount}/${stats.switchableCount}`} />
          <Stat
            label="Ort. sıcaklık"
            value={stats.averageTemperature == null ? '—' : `${stats.averageTemperature.toFixed(1)}°`}
          />
          <Stat label="Oda" value={String(rooms.length)} />
        </View>

        {rooms.length === 0 ? (
          <ActivityIndicator color={theme.muted} style={{ marginTop: 32 }} />
        ) : (
          rooms.map((room) => <RoomSection key={room.id} room={room} />)
        )}
      </ScrollView>
      <ErrorToast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 96 },
  eyebrowRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { fontSize: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 24 },
});
