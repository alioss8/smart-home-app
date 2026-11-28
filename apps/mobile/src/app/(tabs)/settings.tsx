import Constants from 'expo-constants';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { tapFeedback } from '../../haptics';
import { clearPersistentState } from '../../hooks/usePersistentState';
import { STATUS_LABELS } from '../../components/ConnectionBadge';
import { Screen } from '../../components/Screen';
import { SectionTitle } from '../../components/SectionTitle';
import { useTheme, type ThemeMode } from '../../theme';

const THEME_OPTIONS: { mode: ThemeMode; label: string; hint: string }[] = [
  { mode: 'system', label: 'Otomatik', hint: 'Telefonun ayarını izler' },
  { mode: 'light', label: 'Açık', hint: 'Her zaman açık tema' },
  { mode: 'dark', label: 'Koyu', hint: 'Her zaman koyu tema' },
];

export default function SettingsTab() {
  const { theme, mode, setMode } = useTheme();
  const store = useHomeStore();
  const status = useHome((s) => s.status);
  const adapterMode = useHome((s) => s.mode);

  const groupStyle = [styles.group, { backgroundColor: theme.surface, borderColor: theme.border }];

  return (
    <Screen title="Ayarlar">
      <View style={styles.section}>
        <SectionTitle>Tema</SectionTitle>
        <View style={groupStyle} accessibilityRole="radiogroup">
          {THEME_OPTIONS.map((option, i) => {
            const selected = option.mode === mode;
            return (
              <Pressable
                key={option.mode}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  tapFeedback();
                  setMode(option.mode);
                }}
                style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
              >
                <View style={styles.rowText}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{option.label}</Text>
                  <Text style={{ color: theme.muted, fontSize: 13 }}>{option.hint}</Text>
                </View>
                <View style={[styles.radio, { borderColor: selected ? theme.accent : theme.border }]}>
                  {selected ? <View style={[styles.radioDot, { backgroundColor: theme.accent }]} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle>Bağlantı</SectionTitle>
        <View style={groupStyle}>
          <InfoRow label="Kaynak" value={adapterMode === 'mock' ? 'Demo (sahte veri)' : 'ESP32 (MQTT)'} />
          <InfoRow label="Durum" value={STATUS_LABELS[status]} divider />
          <Pressable
            accessibilityRole="button"
            disabled={status === 'connecting'}
            onPress={() => void (status === 'connected' ? store.stop() : store.refresh())}
            style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border }]}
          >
            <Text style={{ color: status === 'connecting' ? theme.muted : theme.accent, fontWeight: '600' }}>
              {status === 'connected' ? 'Bağlantıyı kes' : 'Bağlan'}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.footnote, { color: theme.muted }]}>
          Bağlantı kopunca uygulamanın nasıl davrandığını görmek için kullanabilirsin.
        </Text>
      </View>

      <View style={styles.section}>
        <SectionTitle>Veriler</SectionTitle>
        <View style={groupStyle}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert('Tercihleri sıfırla', 'Kaydedilen tüm tercihler silinip varsayılanlara dönülecek.', [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Sıfırla',
                  style: 'destructive',
                  onPress: () => {
                    void clearPersistentState();
                    setMode('system');
                  },
                },
              ])
            }
            style={styles.row}
          >
            <Text style={{ color: theme.danger }}>Tercihleri sıfırla</Text>
          </Pressable>
        </View>
        <Text style={[styles.footnote, { color: theme.muted }]}>
          Tercihlerin bu cihazda saklanır, uygulamayı kapatıp açınca kaybolmaz.
        </Text>
      </View>

      <View style={styles.section}>
        <SectionTitle>Hakkında</SectionTitle>
        <View style={groupStyle}>
          <InfoRow label="Sürüm" value={Constants.expoConfig?.version ?? '—'} />
        </View>
      </View>
    </Screen>
  );
}

function InfoRow({ label, value, divider }: { label: string; value: string; divider?: boolean }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.row, divider && { borderTopWidth: 1, borderTopColor: theme.border }]}>
      <Text style={{ color: theme.muted }}>{label}</Text>
      <Text style={{ color: theme.text }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, gap: 12 },
  rowText: { flex: 1, gap: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  footnote: { fontSize: 13, marginTop: 8, marginHorizontal: 4 },
});
