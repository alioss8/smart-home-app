import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import type { SensorDevice } from '@smart-home/core';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';

type Props = { device: SensorDevice };

export function SensorCard({ device }: Props) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${device.temperature?.toFixed(1) ?? 'bilinmiyor'} derece`}
      accessibilityHint="Ayrıntıları açar"
      onPress={() => router.push({ pathname: '/device/[id]', params: { id: device.id } })}
      style={({ pressed }) => [
        cardStyles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <Text style={cardStyles.icon}>🌡️</Text>
      <Text style={[cardStyles.name, { color: theme.text }]}>{device.name}</Text>
      <Text style={[cardStyles.value, { color: theme.text }]}>{device.temperature?.toFixed(1) ?? '—'}°C</Text>
      <Text style={{ color: theme.muted }}>Nem %{device.humidity?.toFixed(0) ?? '—'}</Text>
    </Pressable>
  );
}
