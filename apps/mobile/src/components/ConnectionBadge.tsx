import { StyleSheet, Text, View } from 'react-native';
import type { ConnectionStatus } from '@smart-home/core';
import { useHome } from '@smart-home/core/react';
import { useTheme } from '../theme';

export const STATUS_LABELS: Record<ConnectionStatus, string> = {
  idle: 'Bağlı değil',
  connecting: 'Bağlanıyor',
  connected: 'Bağlı',
  error: 'Hata',
};

/** Pill showing connection status and whether we talk to the mock or a real ESP32. */
export function ConnectionBadge() {
  const { theme } = useTheme();
  const status = useHome((s) => s.status);
  const mode = useHome((s) => s.mode);

  const dotColor = { idle: theme.muted, connecting: theme.warn, connected: theme.ok, error: theme.danger }[status];

  return (
    <View
      accessible
      accessibilityLabel={`Bağlantı: ${STATUS_LABELS[status]}, ${mode === 'mock' ? 'demo modu' : 'ESP32'}`}
      style={[styles.badge,{ backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={{ color: theme.text }}>{STATUS_LABELS[status]}</Text>
      <Text style={{ color: theme.muted }}> · {mode === 'mock' ? 'Demo' : 'ESP32'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
