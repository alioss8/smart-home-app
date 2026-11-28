import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { cardStyles } from './cardStyles';

type Props = { label: string; value: string };

export function Stat({ label, value }: Props) {
  const { theme } = useTheme();

  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat,{ backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
      <Text style={[cardStyles.value, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, padding: 12, borderRadius: 16, borderWidth: 1, gap: 4 },
  label: { fontSize: 12 },
});
