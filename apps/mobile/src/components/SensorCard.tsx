import { router } from 'expo-router';
import { Text } from 'react-native';
import type { SensorDevice } from '@smart-home/core';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';
import { DeviceIcon } from './DeviceIcon';
import { PressableScale } from './PressableScale';

type Props = { device: SensorDevice };

export function SensorCard({ device }: Props) {
  const { theme } = useTheme();
  const { t } = useT();
  const temperature = device.temperature?.toFixed(1);
  const humidity = device.humidity?.toFixed(0);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t.card.sensorLabel(device.name, temperature, humidity)}
      accessibilityHint={t.card.sensorHint}
      onPress={() => router.push({ pathname: '/device/[id]', params: { id: device.id } })}
      style={[cardStyles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <DeviceIcon kind="sensor" on color={theme.accent} />
      <Text style={[cardStyles.name, { color: theme.text }]}>{device.name}</Text>
      <Text style={[cardStyles.value, { color: theme.text }]}>{temperature ?? '—'}°C</Text>
      <Text style={{ color: theme.muted }}>{t.card.humidity(humidity ?? '—')}</Text>
    </PressableScale>
  );
}
