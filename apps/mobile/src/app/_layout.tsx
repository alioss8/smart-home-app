import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { AutomationsProvider } from '../automations';
import { ErrorToast } from '../components/ErrorToast';
import { LanguageProvider, useT } from '../i18n';
import { ThemeProvider, useTheme } from '../theme';

const store = new HomeStore(new MockAdapter({ failureRate: 0.05 }));
void store.start();

/**
 * Root of every screen. Providers live here so tabs, detail screens and any
 * future modal all share the same store, theme, language and automations.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <HomeStoreProvider store={store}>
        <ThemeProvider>
          <LanguageProvider>
            <AutomationsProvider>
              <RootStack />
            </AutomationsProvider>
          </LanguageProvider>
        </ThemeProvider>
      </HomeStoreProvider>
    </SafeAreaProvider>
  );
}

/** Separate component so it can call useTheme() and useT() inside their providers. */
function RootStack() {
  const { theme, isDark } = useTheme();
  const { t } = useT();

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.surface },
          headerTintColor: theme.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="device/[id]" options={{ title: t.device.title, headerBackTitle: t.common.back }} />
        <Stack.Screen name="automation/new" options={{ title: t.newRule.title, presentation: 'modal' }} />
      </Stack>
      <ErrorToast />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
