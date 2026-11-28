import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useTheme } from '../../theme';

/** Emoji icons for now; a proper icon set comes with the polish step. */
function TabIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{glyph}</Text>;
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
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Ana sayfa', tabBarIcon: ({ focused }) => <TabIcon glyph="🏠" focused={focused} /> }}
      />
      <Tabs.Screen
        name="rooms"
        options={{ title: 'Odalar', tabBarIcon: ({ focused }) => <TabIcon glyph="🚪" focused={focused} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Ayarlar', tabBarIcon: ({ focused }) => <TabIcon glyph="⚙️" focused={focused} /> }}
      />
    </Tabs>
  );
}
