import { StyleSheet, Text, View } from 'react-native';
import { useHome } from '@smart-home/core/react';
import { useT } from '../i18n';
import { useTheme } from '../theme';

/** Pill showing connection status and whether we talk to the mock or a real ESP32. */
export function ConnectionBadge() {
  const { theme } = useTheme();
  const { t } = useT();
  const status = useHome((s) => s.status);
  const mode = useHome((s) => s.mode);

  const dotColor = { idle: theme.muted, connecting: theme.warn, connected: theme.ok, error: theme.danger }[status];

  return (
    <View
      accessible
      accessibilityLabel={t.badgeLabel(t.status[status], mode === 'mock')}
      style={[styles.badge, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={{ color: theme.text }}>{t.status[status]}</Text>
      <Text style={{ color: theme.muted }}> · {t.source[mode]}</Text>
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
