import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { HomeScreen } from './HomeScreen';
import { ThemeProvider, useTheme } from './theme';

const store = new HomeStore(new MockAdapter({ failureRate: 0.05 }));
void store.start();

/** Follows the theme chosen in the app, not just the phone's setting. */
function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <HomeStoreProvider store={store}>
        <ThemeProvider>
          <HomeScreen />
          <ThemedStatusBar />
        </ThemeProvider>
      </HomeStoreProvider>
    </SafeAreaProvider>
  );
}
