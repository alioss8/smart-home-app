import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  devicesInRoom,
  summary,
  type ConnectionStatus,
  type Room,
  type SensorDevice,
  type SwitchableDevice,
} from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { useTheme, type Theme, type ThemeMode } from './theme';

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  idle: 'Bağlı değil',
  connecting: 'Bağlanıyor',
  connected: 'Bağlı',
  error: 'Hata',
};

export function HomeScreen() {
  const { theme, mode: themeMode, setMode } = useTheme();
  const rooms = useHome((s) => s.rooms);
  const status = useHome((s) => s.status);
  const mode = useHome((s) => s.mode);
  const stats = useHome(summary);

  const dotColor = { idle: theme.muted, connecting: theme.warn, connected: theme.ok, error: theme.danger }[status];
  
  const nextMode: Record<ThemeMode, ThemeMode> = {
  system: 'light',
  light: 'dark',     
  dark: 'system',    
};
const modeLabel: Record<ThemeMode, string> = {
  system: 'Otomatik',
  light: 'Açık',
  dark: 'Koyu',
};

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: theme.muted }]}>Akıllı Ev</Text>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]}>Evim</Text>
          <Pressable onPress={() => setMode(nextMode[themeMode])}     hitSlop={8}>
            <Text style={{ color: theme.muted }}>{modeLabel[themeMode]}</Text>
          </Pressable>
          <View style={[styles.badge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.dot, { backgroundColor: dotColor }]} />
            <Text style={{ color: theme.text }}>{STATUS_LABELS[status]}</Text>
            <Text style={{ color: theme.muted }}> · {mode === 'mock' ? 'Demo' : 'ESP32'}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat theme={theme} label="Açık cihaz" value={`${stats.activeCount}/${stats.switchableCount}`} />
          <Stat
            theme={theme}
            label="Ort. sıcaklık"
            value={stats.averageTemperature == null ? '—' : `${stats.averageTemperature.toFixed(1)}°`}
          />
          <Stat theme={theme} label="Oda" value={String(rooms.length)} />
        </View>

        {rooms.length === 0 ? (
          <ActivityIndicator color={theme.muted} style={{ marginTop: 32 }} />
        ) : (
          rooms.map((room) => <RoomSection key={room.id} room={room} theme={theme} />)
        )}
      </ScrollView>
      <ErrorToast theme={theme} />
    </SafeAreaView>
  );
}

function Stat({ label, value, theme }: { label: string; value: string; theme: Theme }) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.statLabel, { color: theme.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

function RoomSection({ room, theme }: { room: Room; theme: Theme }) {
  const store = useHomeStore();
  const devices = useHome((s) => devicesInRoom(s, room.id));
  const switchable = devices.filter((d) => d.kind !== 'sensor');
  const anyOn = switchable.some((d) => d.on);

  return (
    <View style={styles.room}>
      <View style={styles.roomHeader}>
        <Text style={[styles.roomTitle, { color: theme.text }]}>{room.name}</Text>
        {switchable.length > 1 && (
          <Pressable onPress={() => store.setRoomPower(room.id, !anyOn)} hitSlop={8}>
            <Text style={{ color: theme.muted }}>{anyOn ? 'Hepsini kapat' : 'Hepsini aç'}</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.grid}>
        {devices.map((device) =>
          device.kind === 'sensor' ? (
            <SensorCard key={device.id} device={device} theme={theme} />
          ) : (
            <SwitchCard key={device.id} device={device} theme={theme} />
          ),
        )}
      </View>
    </View>
  );
}

function SwitchCard({ device, theme }: { device: SwitchableDevice; theme: Theme }) {
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: device.on, busy: pending, disabled: !device.online }}
      accessibilityLabel={device.name}
      disabled={!device.online}
      onPress={() => store.setPower(device.id, !device.on)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: device.on ? theme.accentSoft : theme.surface,
          borderColor: device.on ? theme.accent : theme.border,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <View style={styles.cardTop}>
        <Text style={styles.icon}>{device.kind === 'light' ? '💡' : '🔌'}</Text>
        <View style={[styles.toggle, { backgroundColor: device.on ? theme.accent : theme.border }]}>
          <View style={[styles.thumb, { alignSelf: device.on ? 'flex-end' : 'flex-start' }]} />
        </View>
      </View>
      <Text style={[styles.cardName, { color: theme.text }]}>{device.name}</Text>
      {pending ? (
        <ActivityIndicator size="small" color={theme.muted} style={{ alignSelf: 'flex-start' }} />
      ) : (
        <Text style={{ color: theme.muted }}>{device.on ? 'Açık' : 'Kapalı'}</Text>
      )}
    </Pressable>
  );
}

function SensorCard({ device, theme }: { device: SensorDevice; theme: Theme }) {
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={styles.icon}>🌡️</Text>
      <Text style={[styles.cardName, { color: theme.text }]}>{device.name}</Text>
      <Text style={[styles.statValue, { color: theme.text }]}>{device.temperature?.toFixed(1) ?? '—'}°C</Text>
      <Text style={{ color: theme.muted }}>Nem %{device.humidity?.toFixed(0) ?? '—'}</Text>
    </View>
  );
}

function ErrorToast({ theme }: { theme: Theme }) {
  const store = useHomeStore();
  const error = useHome((s) => s.error);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => store.dismissError(), 4000);
    return () => clearTimeout(timer);
  }, [error, store]);

  if (!error) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      onPress={() => store.dismissError()}
      style={[styles.toast, { backgroundColor: theme.danger }]}
    >
      <Text style={styles.toastText}>{error}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 96 },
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
  stat: { flex: 1, padding: 12, borderRadius: 16, borderWidth: 1, gap: 4 },
  statLabel: { fontSize: 12 },
  statValue: { fontSize: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
  room: { marginBottom: 24 },
  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  roomTitle: { fontSize: 18, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexBasis: '47%', flexGrow: 1, minHeight: 130, padding: 14, borderRadius: 16, borderWidth: 1, gap: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  icon: { fontSize: 24 },
  cardName: { fontWeight: '600', marginTop: 4 },
  toggle: { width: 40, height: 24, borderRadius: 12, padding: 3, justifyContent: 'center' },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 32, padding: 14, borderRadius: 12 },
  toastText: { color: '#fff', textAlign: 'center' },
});
