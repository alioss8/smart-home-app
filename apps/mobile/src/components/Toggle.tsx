import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const TRACK_WIDTH = 40;
const THUMB_SIZE = 18;
const PADDING = 3;
const TRAVEL = TRACK_WIDTH - THUMB_SIZE - PADDING * 2;

type Props = { on: boolean; onColor: string; offColor: string };

/**
 * Visual-only switch (the parent card handles the press). The thumb slides
 * with a spring on the UI thread, and the motion is skipped when the user has
 * "reduce motion" turned on.
 */
export function Toggle({ on, onColor, offColor }: Props) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    const target = on ? 1 : 0;
    progress.value = reduceMotion ? target : withSpring(target, { damping: 18, stiffness: 220 });
  }, [on, reduceMotion, progress]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [offColor, onColor]),
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * TRAVEL }],
  }));

  return (
    <Animated.View style={[styles.track, trackStyle]}>
      <Animated.View style={[styles.thumb, thumbStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { width: TRACK_WIDTH, height: 24, borderRadius: 12, padding: PADDING, justifyContent: 'center' },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: THUMB_SIZE / 2, backgroundColor: '#fff' },
});
