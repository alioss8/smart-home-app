import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { DeviceKind } from '@smart-home/core';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<DeviceKind, { on: IconName; off: IconName }> = {
  light: { on: 'bulb', off: 'bulb-outline' },
  plug: { on: 'flash', off: 'flash-outline' },
  sensor: { on: 'thermometer', off: 'thermometer-outline' },
};

type Props = { kind: DeviceKind; on?: boolean; size?: number; color: string };

/** Device icon; filled when the device is on, outlined when off. Decorative, so hidden from screen readers. */
export function DeviceIcon({ kind, on = false, size = 24, color }: Props) {
  return (
    <Ionicons
      name={on ? ICONS[kind].on : ICONS[kind].off}
      size={size}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
