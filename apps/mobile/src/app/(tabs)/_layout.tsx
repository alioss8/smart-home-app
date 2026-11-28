import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { tapFeedback } from '../../haptics';
import { useTheme } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Filled icon for the active tab, outline for the rest. */
function tabIcon(name: string) {
  return ({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) => (
    <Ionicons name={(focused ? name : `${name}-outline`) as IconName} size={size} color={color as string} />
  );
}

export default function TabsLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        sceneStyle: { backgroundColor: theme.bg },
      }}
      screenListeners={{ tabPress: tapFeedback }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana sayfa', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="rooms" options={{ title: 'Odalar', tabBarIcon: tabIcon('grid') }} />
      <Tabs.Screen name="scenes" options={{ title: 'Senaryolar', tabBarIcon: tabIcon('sparkles') }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
