// Reanimated 4 needs its native UI runtime even when loaded under Jest, so tests
// use a small stand-in: animated components render as plain ones and every
// animation jumps straight to its final value. Tests check behaviour, not motion.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const passthrough = (component: unknown) => component;
  const entering = { springify: () => entering, damping: () => entering, duration: () => entering };
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: passthrough },
    createAnimatedComponent: passthrough,
    useSharedValue: (value: unknown) => ({ value }),
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    withSpring: (value: unknown) => value,
    withTiming: (value: unknown) => value,
    interpolateColor: () => undefined,
    FadeInDown: entering,
    FadeOutDown: entering,
  };
});

// In-memory AsyncStorage so the theme provider can load and save without a device.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Haptics do nothing in tests.
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

// Cards navigate on long press; record the calls instead of mounting a router.
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));
