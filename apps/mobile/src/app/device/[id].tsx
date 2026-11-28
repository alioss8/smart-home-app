import { Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SensorDevice, SwitchableDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { cardStyles } from '../../components/cardStyles';
import { useTheme } from '../../theme';

const KIND_LABELS = { light: 'Işık', plug: 'Priz', sensor: 'Sıcaklık / nem sensörü' } as const;

function formatTime(at: number | null) {
  if (at == null) return '—';
  return new Date(at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function DeviceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const device = useHome((s) => s.devices[id]);
  const roomName = useHome((s) => s.rooms.find((r) => r.id === device?.roomId)?.name);

  if (!device) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Stack.Screen options={{ title: 'Cihaz' }} />
        <Text style={{ color: theme.muted }}>Cihaz bulunamadı.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: device.name }} />

      {device.kind === 'sensor' ? <SensorPanel device={device} /> : <PowerPanel device={device} />}

      <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Row label="Tür" value={KIND_LABELS[device.kind]} />
        <Row label="Oda" value={roomName ?? '—'} divider />
        <Row
          label="Bağlantı"
          divider
          value={
            <Text style={{ color: device.online ? theme.ok : theme.danger }}>
              {device.online ? 'Çevrimiçi' : 'Çevrimdışı'}
            </Text>
          }
        />
      </View>
    </ScrollView>
  );
}

function PowerPanel({ device }: { device: SwitchableDevice }) {
  const { theme } = useTheme();
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: device.on, busy: pending, disabled: !device.online }}
      accessibilityLabel={`${device.name} gücü`}
      disabled={!device.online}
      onPress={() => store.setPower(device.id, !device.on)}
      style={[
        styles.hero,
        {
          backgroundColor: device.on ? theme.accentSoft : theme.surface,
          borderColor: device.on ? theme.accent : theme.border,
        },
      ]}
    >
      <Text style={styles.heroIcon}>{device.kind === 'light' ? '💡' : '🔌'}</Text>
      {pending ? (
        <ActivityIndicator color={theme.muted} />
      ) : (
        <Text style={[styles.heroValue, { color: theme.text }]}>{device.on ? 'Açık' : 'Kapalı'}</Text>
      )}
      <Text style={{ color: theme.muted }}>{device.on ? 'Kapatmak için dokun' : 'Açmak için dokun'}</Text>
    </Pressable>
  );
}

function SensorPanel({ device }: { device: SensorDevice }) {
  const { theme } = useTheme();
  const readings = useHome((s) => s.history[device.id]);
  const recent = (readings ?? []).slice(-5).reverse();

  return (
    <>
      <View style={[styles.hero, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={styles.heroIcon}>🌡️</Text>
        <Text style={[styles.heroValue, { color: theme.text }]}>{device.temperature?.toFixed(1) ?? '—'}°C</Text>
        <Text style={{ color: theme.muted }}>
          Nem %{device.humidity?.toFixed(0) ?? '—'} · Son ölçüm {formatTime(device.updatedAt)}
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Son ölçümler</Text>
      <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {recent.length === 0 ? (
          <Row label="Henüz ölçüm yok" value="" />
        ) : (
          recent.map((r, i) => (
            <Row
              key={r.at}
              divider={i > 0}
              label={formatTime(r.at)}
              value={`${r.temperature.toFixed(1)}°C · %${r.humidity.toFixed(0)}`}
            />
          ))
        )}
      </View>
    </>
  );
}

function Row({ label, value, divider }: { label: string; value: ReactNode; divider?: boolean }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.row, divider && { borderTopWidth: 1, borderTopColor: theme.border }]}>
      <Text style={{ color: theme.muted }}>{label}</Text>
      {typeof value === 'string' ? <Text style={{ color: theme.text }}>{value}</Text> : value}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 16, paddingBottom: 48 },
  hero: { alignItems: 'center', gap: 8, padding: 24, borderRadius: 20, borderWidth: 1 },
  heroIcon: { fontSize: 48 },
  heroValue: { ...cardStyles.value, fontSize: 36 },
  sectionTitle: { fontSize: 18, fontWeight: '600' },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, gap: 12 },
});
