import { createContext, createElement, useContext, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type { HomeState, HomeStore } from './store';

const HomeStoreContext = createContext<HomeStore | null>(null);

export function HomeStoreProvider({ store, children }: { store: HomeStore; children: ReactNode }) {
  return createElement(HomeStoreContext.Provider, { value: store }, children);
}

export function useHomeStore(): HomeStore {
  const store = useContext(HomeStoreContext);
  if (!store) throw new Error('useHomeStore must be used inside <HomeStoreProvider>');
  return store;
}

/**
 * Works unchanged in React DOM and React Native. The selector result is cached
 * per state snapshot, so selectors may return fresh arrays/objects safely.
 */
export function useHome<T>(selector: (state: HomeState) => T): T {
  const store = useHomeStore();
  const cache = useRef<{ state: HomeState; value: T } | null>(null);
  const getSnapshot = () => {
    const state = store.getState();
    if (cache.current?.state !== state) cache.current = { state, value: selector(state) };
    return cache.current.value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}
