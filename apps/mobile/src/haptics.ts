import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Haptics are a nice-to-have: on web or an unsupported device they silently do nothing.
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

/** Light tick for toggles and selections. */
export function tapFeedback() {
  if (supported) void Haptics.selectionAsync().catch(() => {});
}

/** Stronger buzz when a command fails, so the user notices the rollback. */
export function errorFeedback() {
  if (supported) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
