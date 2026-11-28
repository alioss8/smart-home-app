import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';

/** A grey block that gently pulses while real content is loading. */
export function SkeletonBlock({ width, height }: { width: DimensionValue; height: number }) {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return <Animated.View style={{ width, height, borderRadius: 6, backgroundColor: theme.border, opacity }} />;
}

/** Placeholder shaped like a device card, so the layout doesn't jump when data arrives. */
export function SkeletonCard() {
  const { theme } = useTheme();
  return (
    <View
      style={[cardStyles.card, styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <SkeletonBlock width={28} height={28} />
      <SkeletonBlock width="70%" height={14} />
      <SkeletonBlock width="40%" height={12} />
    </View>
  );
}

export function SkeletonGrid({ count }: { count: number }) {
  const { t } = useT();
  return (
    <View style={styles.grid} accessible accessibilityLabel={t.common.loading}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
