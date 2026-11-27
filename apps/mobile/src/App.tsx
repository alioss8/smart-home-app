import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { HomeScreen } from './HomeScreen';
import { ThemeProvider } from './theme';

const store = new HomeStore(new MockAdapter({ failureRate: 0.05 }));
void store.start();

export default function App() {
  return (
    <SafeAreaProvider>
      <HomeStoreProvider store={store}>
        <ThemeProvider>
          <HomeScreen />
        <StatusBar style="auto" />
        </ThemeProvider>
      </HomeStoreProvider>
    </SafeAreaProvider>
  );
}
