import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { AutomationsProvider } from '../automations';
import { ErrorToast } from '../components/ErrorToast';
import { ThemeProvider, useTheme } from '../theme';

const store = new HomeStore(new MockAdapter({ failureRate: 0.05 }));
void store.start();

/**
 * Root of every screen. Providers live here so tabs, detail screens and any
 * future modal all share the same store and theme.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <HomeStoreProvider store={store}>
        <ThemeProvider>
          <AutomationsProvider>
            <RootStack />
          </AutomationsProvider>
        </ThemeProvider>
      </HomeStoreProvider>
    </SafeAreaProvider>
  );
}

/** Separate component so it can call useTheme() inside <ThemeProvider>. */
function RootStack() {
  const { theme, isDark } = useTheme();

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
        <Stack.Screen name="device/[id]" options={{ title: 'Cihaz', headerBackTitle: 'Geri' }} />
        <Stack.Screen name="automation/new" options={{ title: 'Yeni kural', presentation: 'modal' }} />
      </Stack>
      <ErrorToast />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
