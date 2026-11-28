import { StyleSheet, Text, View } from 'react-native';
import { isSwitchable, summary, type Device, type HomeState, type SensorDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { ConnectionBadge } from '../../components/ConnectionBadge';
import { Screen } from '../../components/Screen';
import { SectionTitle } from '../../components/SectionTitle';
import { SensorCard } from '../../components/SensorCard';
import { SkeletonGrid } from '../../components/Skeleton';
import { Stat } from '../../components/Stat';
import { SwitchCard } from '../../components/SwitchCard';
import { useT } from '../../i18n';
import { useTheme } from '../../theme';

function allDevices(state: HomeState): Device[] {
  return state.deviceOrder.map((id) => state.devices[id]).filter((d): d is Device => !!d);
}

const selectSensors = (s: HomeState) => allDevices(s).filter((d): d is SensorDevice => d.kind === 'sensor');
const selectActive = (s: HomeState) => allDevices(s).filter(isSwitchable).filter((d) => d.on);

export default function HomeTab() {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const loaded = useHome((s) => s.rooms.length > 0);
  const roomCount = useHome((s) => s.rooms.length);
  const stats = useHome(summary);
  const sensors = useHome(selectSensors);
  const active = useHome(selectActive);

  return (
    <Screen eyebrow={t.home.eyebrow} title={t.home.title} accessory={<ConnectionBadge />} onRefresh={() => store.refresh()}>
      <View style={styles.stats}>
        <Stat label={t.home.activeDevices} value={`${stats.activeCount}/${stats.switchableCount}`} />
        <Stat
          label={t.home.avgTemperature}
          value={stats.averageTemperature == null ? '—' : `${stats.averageTemperature.toFixed(1)}°`}
        />
        <Stat label={t.home.rooms} value={String(roomCount)} />
      </View>

      {!loaded ? (
        <>
          <View style={styles.section}>
            <SectionTitle>{t.home.climate}</SectionTitle>
            <SkeletonGrid count={2} />
          </View>
          <View style={styles.section}>
            <SectionTitle>{t.home.activeNow}</SectionTitle>
            <SkeletonGrid count={2} />
          </View>
        </>
      ) : (
        <>
          <View style={styles.section}>
            <SectionTitle>{t.home.climate}</SectionTitle>
            <View style={styles.grid}>
              {sensors.map((device) => (
                <SensorCard key={device.id} device={device} />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionTitle>{t.home.activeNow}</SectionTitle>
            {active.length === 0 ? (
              <Text style={{ color: theme.muted }}>{t.home.allOff}</Text>
            ) : (
              <View style={styles.grid}>
                {active.map((device) => (
                  <SwitchCard key={device.id} device={device} />
                ))}
              </View>
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  section: { marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
