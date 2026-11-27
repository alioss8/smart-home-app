import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { useTheme } from '../theme';

const AUTO_DISMISS_MS = 4000;

export function ErrorToast() {
  const { theme } = useTheme();
  const store = useHomeStore();
  const error = useHome((s) => s.error);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => store.dismissError(), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [error, store]);

  if (!error) return null;
  return (
    <Pressable
      accessibilityRole="alert"
      onPress={() => store.dismissError()}
      style={[styles.toast, { backgroundColor: theme.danger }]}
    >
      <Text style={styles.text}>{error}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', left: 16, right: 16, bottom: 32, padding: 14, borderRadius: 12 },
  text: { color: '#fff', textAlign: 'center' },
});
