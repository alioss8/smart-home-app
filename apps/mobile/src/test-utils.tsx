import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { LanguageProvider, type Language } from './i18n';
import { ThemeProvider } from './theme';

/**
 * A store backed by the mock ESP32 with no network delay and no random
 * failures, already connected. Call `store.stop()` after the test.
 */
export async function connectedStore(options: ConstructorParameters<typeof MockAdapter>[0] = {}) {
  const store = new HomeStore(new MockAdapter({ latencyMs: 0, sensorIntervalMs: 60_000, ...options }));
  await store.start();
  return store;
}

/** Renders a component inside the same providers the app uses. Await it (RNTL v14 renders async). */
export function renderWithProviders(ui: ReactElement, store: HomeStore, language: Language = 'tr') {
  return render(
    <HomeStoreProvider store={store}>
      <ThemeProvider>
        <LanguageProvider force={language}>{ui}</LanguageProvider>
      </ThemeProvider>
    </HomeStoreProvider>,
  );
}
