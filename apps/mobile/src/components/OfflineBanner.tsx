import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { useT } from '../i18n';
import { useTheme } from '../theme';

/**
 * Shown when the connection to the house is not live. Devices stay on screen
 * with their last known state, and the user gets a one-tap way back.
 */
export function OfflineBanner() {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const status = useHome((s) => s.status);
  const hasData = useHome((s) => s.deviceOrder.length > 0);

  // First load is handled by skeleton cards, not by this banner.
  if (status === 'connected' || (!hasData && status === 'connecting')) return null;

  const reconnecting = status === 'connecting';
  const message = status === 'error' ? t.offline.error : reconnecting ? t.offline.reconnecting : t.offline.disconnected;

  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: theme.accentSoft, borderColor: theme.warn }]}
    >
      <Text style={[styles.text, { color: theme.text }]}>{message}</Text>
      {reconnecting ? (
        <ActivityIndicator color={theme.warn} />
      ) : (
        <Pressable accessibilityRole="button" onPress={() => void store.refresh()} hitSlop={8}>
          <Text style={[styles.action, { color: theme.warn }]}>{t.offline.reconnect}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  text: { flex: 1 },
  action: { fontWeight: '600' },
});
