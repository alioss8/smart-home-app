import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { errorFeedback } from '../haptics';
import { useT } from '../i18n';
import { useTheme } from '../theme';

const AUTO_DISMISS_MS = 4000;

export function ErrorToast() {
  const { theme } = useTheme();
  const { t } = useT();
  const store = useHomeStore();
  const error = useHome((s) => s.error);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!error) return;
    // Buzz and read the message aloud for screen-reader users, then hide it.
    errorFeedback();
    AccessibilityInfo.announceForAccessibility(error);
    const timer = setTimeout(() => store.dismissError(), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [error, store]);

  if (!error) return null;
  return (
    <Animated.View
      style={styles.wrapper}
      entering={reduceMotion ? undefined : FadeInDown.springify().damping(18)}
      exiting={reduceMotion ? undefined : FadeOutDown.duration(150)}
    >
      <Pressable
        accessibilityRole="alert"
        accessibilityHint={t.toast.dismissHint}
        onPress={() => store.dismissError()}
        style={[styles.toast, { backgroundColor: theme.danger }]}
      >
        <Text style={styles.text}>{error}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 16, right: 16, bottom: 32 },
  toast: { padding: 14, borderRadius: 12 },
  text: { color: '#fff', textAlign: 'center' },
});
