import { Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SensorDevice, SensorReading, SwitchableDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { cardStyles } from '../../components/cardStyles';
import { DeviceIcon } from '../../components/DeviceIcon';
import { PressableScale } from '../../components/PressableScale';
import { SensorChart } from '../../components/SensorChart';
import { tapFeedback } from '../../haptics';
import { useT } from '../../i18n';
import { useTheme } from '../../theme';

/** Stable fallback so the selector doesn't return a new [] on every render. */
const EMPTY_READINGS: SensorReading[] = [];

function formatTime(at: number | null, locale: string) {
  if (at == null) return '—';
  return new Date(at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function DeviceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { t } = useT();
  const device = useHome((s) => s.devices[id]);
  const roomName = useHome((s) => s.rooms.find((r) => r.id === device?.roomId)?.name);

  if (!device) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Stack.Screen options={{ title: t.device.title }} />
        <Text style={{ color: theme.muted }}>{t.device.notFound}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: device.name }} />

      {device.kind === 'sensor' ? <SensorPanel device={device} /> : <PowerPanel device={device} />}

      <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Row label={t.device.type} value={t.device.kind[device.kind]} />
        <Row label={t.device.room} value={roomName ?? '—'} divider />
        <Row
          label={t.device.connection}
          divider
          value={
            <Text style={{ color: device.online ? theme.ok : theme.danger }}>
              {device.online ? t.common.online : t.common.offline}
            </Text>
          }
        />
      </View>
    </ScrollView>
  );
}

function PowerPanel({ device }: { device: SwitchableDevice }) {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityState={{ checked: device.on, busy: pending, disabled: !device.online }}
      accessibilityLabel={t.device.power(device.name)}
      disabled={!device.online}
      onPress={() => {
        tapFeedback();
        void store.setPower(device.id, !device.on);
      }}
      style={[
        styles.hero,
        {
          backgroundColor: device.on ? theme.accentSoft : theme.surface,
          borderColor: device.on ? theme.accent : theme.border,
        },
      ]}
    >
      <DeviceIcon kind={device.kind} on={device.on} size={56} color={device.on ? theme.accent : theme.muted} />
      {pending ? (
        <ActivityIndicator color={theme.muted} />
      ) : (
        <Text style={[styles.heroValue, { color: theme.text }]}>{device.on ? t.common.on : t.common.off}</Text>
      )}
      <Text style={{ color: theme.muted }}>{device.on ? t.device.tapToTurnOff : t.device.tapToTurnOn}</Text>
    </PressableScale>
  );
}

function SensorPanel({ device }: { device: SensorDevice }) {
  const { theme } = useTheme();
  const { t } = useT();
  const readings = useHome((s) => s.history[device.id]) ?? EMPTY_READINGS;

  return (
    <>
      <View style={[styles.hero, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <DeviceIcon kind="sensor" on size={56} color={theme.accent} />
        <Text style={[styles.heroValue, { color: theme.text }]}>{device.temperature?.toFixed(1) ?? '—'}°C</Text>
        <Text style={{ color: theme.muted }}>
          {t.device.lastReading(device.humidity?.toFixed(0) ?? '—', formatTime(device.updatedAt, t.locale))}
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>{t.device.history}</Text>
      <SensorChart readings={readings} />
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
  heroValue: { ...cardStyles.value, fontSize: 36 },
  sectionTitle: { fontSize: 18, fontWeight: '600' },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, gap: 12 },
});
