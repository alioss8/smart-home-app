import { StyleSheet } from 'react-native';

/** Styles shared by the device cards (SwitchCard, SensorCard) and Stat. */
export const cardStyles = StyleSheet.create({
  card: { flexBasis: '47%', flexGrow: 1, minHeight: 130, padding: 14, borderRadius: 16, borderWidth: 1, gap: 4 },
  icon: { fontSize: 24 },
  name: { fontWeight: '600', marginTop: 4 },
  value: { fontSize: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
