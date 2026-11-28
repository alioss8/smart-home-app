import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { tapFeedback } from '../../haptics';
import { useT } from '../../i18n';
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
  const { t } = useT();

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
      <Tabs.Screen name="index" options={{ title: t.tabs.home, tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="rooms" options={{ title: t.tabs.rooms, tabBarIcon: tabIcon('grid') }} />
      <Tabs.Screen name="scenes" options={{ title: t.tabs.scenes, tabBarIcon: tabIcon('sparkles') }} />
      <Tabs.Screen name="settings" options={{ title: t.tabs.settings, tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
