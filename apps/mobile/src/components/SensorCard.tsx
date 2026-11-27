import { Text, View } from 'react-native';
import type { SensorDevice } from '@smart-home/core';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';

type Props = { device: SensorDevice };

export function SensorCard({ device }: Props) {
  const { theme } = useTheme();

  return (
    <View style={[cardStyles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={cardStyles.icon}>🌡️</Text>
      <Text style={[cardStyles.name, { color: theme.text }]}>{device.name}</Text>
      <Text style={[cardStyles.value, { color: theme.text }]}>{device.temperature?.toFixed(1) ?? '—'}°C</Text>
      <Text style={{ color: theme.muted }}>Nem %{device.humidity?.toFixed(0) ?? '—'}</Text>
    </View>
  );
}
