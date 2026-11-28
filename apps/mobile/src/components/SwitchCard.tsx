import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { SwitchableDevice } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { tapFeedback } from '../haptics';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';
import { DeviceIcon } from './DeviceIcon';
import { PressableScale } from './PressableScale';
import { Toggle } from './Toggle';

type Props = { device: SwitchableDevice };

export function SwitchCard({ device }: Props) {
  const { theme } = useTheme();
  const store = useHomeStore();
  const pending = useHome((s) => !!s.pending[device.id]);

  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityLabel={device.name}
      accessibilityState={{ checked: device.on, busy: pending, disabled: !device.online }}
      accessibilityHint="Ayrıntılar için basılı tutun"
      accessibilityActions={[{ name: 'longpress', label: 'Ayrıntıları aç' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'longpress') openDetails();
      }}
      disabled={!device.online}
      onPress={() => {
        tapFeedback();
        void store.setPower(device.id, !device.on);
      }}
      onLongPress={openDetails}
      style={[
        cardStyles.card,
        {
          backgroundColor: device.on ? theme.accentSoft : theme.surface,
          borderColor: device.on ? theme.accent : theme.border,
          opacity: device.online ? 1 : 0.5,
        },
      ]}
    >
      <View style={styles.top}>
        <DeviceIcon kind={device.kind} on={device.on} color={device.on ? theme.accent : theme.muted} />
        <Toggle on={device.on} onColor={theme.accent} offColor={theme.border} />
      </View>
      <Text style={[cardStyles.name, { color: theme.text }]}>{device.name}</Text>
      {pending ? (
        <ActivityIndicator size="small" color={theme.muted} style={{ alignSelf: 'flex-start' }} />
      ) : (
        <Text style={{ color: theme.muted }}>{!device.online ? 'Çevrimdışı' : device.on ? 'Açık' : 'Kapalı'}</Text>
      )}
    </PressableScale>
  );

  function openDetails() {
    router.push({ pathname: '/device/[id]', params: { id: device.id } });
  }
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
