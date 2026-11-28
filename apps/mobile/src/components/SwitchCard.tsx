import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SwitchableDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';

type Props = { device: SwitchableDevice };

export function SwitchCard({ device }: Props) {
  const { theme } = useTheme();
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: device.on, busy: pending, disabled: !device.online }}
      accessibilityLabel={device.name}
      disabled={!device.online}
      accessibilityHint="Ayrıntılar için basılı tutun"
      onPress={() => store.setPower(device.id, !device.on)}
      onLongPress={() => router.push({ pathname: '/device/[id]', params: { id: device.id } })}
      style={({ pressed }) => [
        cardStyles.card,
        {
          backgroundColor: device.on ? theme.accentSoft : theme.surface,
          borderColor: device.on ? theme.accent : theme.border,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <View style={styles.top}>
        <Text style={cardStyles.icon}>{device.kind === 'light' ? '💡' : '🔌'}</Text>
        <View style={[styles.toggle, { backgroundColor: device.on ? theme.accent : theme.border }]}>
          <View style={[styles.thumb, { alignSelf: device.on ? 'flex-end' : 'flex-start' }]} />
        </View>
      </View>
      <Text style={[cardStyles.name, { color: theme.text }]}>{device.name}</Text>
      {pending ? (
        <ActivityIndicator size="small" color={theme.muted} style={{ alignSelf: 'flex-start' }} />
      ) : (
        <Text style={{ color: theme.muted }}>{device.on ? 'Açık' : 'Kapalı'}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggle: { width: 40, height: 24, borderRadius: 12, padding: 3, justifyContent: 'center' },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
});
