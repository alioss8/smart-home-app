import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** All keys live under one prefix so they are easy to find and wipe. */
const PREFIX = 'smart-home:';

/**
 * Like useState, but the value survives app restarts.
 *
 * - Reads the saved value once on mount; until then `ready` is false and
 *   `initial` is returned, so callers can avoid flashing the wrong UI.
 * - `isValid` guards against stale or hand-edited data: anything that fails it
 *   is ignored and `initial` is used instead.
 * - Writes are fire-and-forget; a failed write only costs the saved copy, the
 *   in-memory value is already updated.
 */
export function usePersistentState<T>(key: string, initial: T, isValid: (value: unknown) => value is T) {
  const storageKey = PREFIX + key;
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (cancelled || raw == null) return;
        const parsed: unknown = JSON.parse(raw);
        if (isValid(parsed)) setValue(parsed);
      })
      .catch(() => {
        // Corrupt JSON or storage unavailable: keep the default.
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
    // Only the key matters here; isValid is expected to be a module-level function.
  }, [storageKey]);

  const update = useCallback(
    (next: T) => {
      setValue(next);
      AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
    },
    [storageKey],
  );

  return [value, update, ready] as const;
}

/** Removes every value this app has saved. */
export async function clearPersistentState() {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX)));
}
