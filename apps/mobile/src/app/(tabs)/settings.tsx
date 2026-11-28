import Constants from 'expo-constants';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { Screen } from '../../components/Screen';
import { SectionTitle } from '../../components/SectionTitle';
import { tapFeedback } from '../../haptics';
import { clearPersistentState } from '../../hooks/usePersistentState';
import { useT, type LanguageSetting } from '../../i18n';
import { useTheme, type ThemeMode } from '../../theme';

const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];
const LANGUAGES: LanguageSetting[] = ['system', 'tr', 'en'];

export default function SettingsTab() {
  const { theme, mode, setMode } = useTheme();
  const { t, setting, setLanguage } = useT();
  const store = useHomeStore();
  const status = useHome((s) => s.status);
  const adapterMode = useHome((s) => s.mode);

  const groupStyle = [styles.group, { backgroundColor: theme.surface, borderColor: theme.border }];

  return (
    <Screen title={t.settings.title}>
      <View style={styles.section}>
        <SectionTitle>{t.settings.theme}</SectionTitle>
        <RadioGroup
          options={THEME_MODES.map((m) => ({ value: m, ...t.settings.themeOptions[m] }))}
          selected={mode}
          onSelect={setMode}
        />
      </View>

      <View style={styles.section}>
        <SectionTitle>{t.settings.language}</SectionTitle>
        <RadioGroup
          options={LANGUAGES.map((l) => ({ value: l, ...t.settings.languageOptions[l] }))}
          selected={setting}
          onSelect={setLanguage}
        />
      </View>

      <View style={styles.section}>
        <SectionTitle>{t.settings.connection}</SectionTitle>
        <View style={groupStyle}>
          <InfoRow label={t.settings.source} value={adapterMode === 'mock' ? t.settings.sourceMock : t.settings.sourceMqtt} />
          <InfoRow label={t.settings.status} value={t.status[status]} divider />
          <Pressable
            accessibilityRole="button"
            disabled={status === 'connecting'}
            onPress={() => void (status === 'connected' ? store.stop() : store.refresh())}
            style={[styles.row, { borderTopWidth: 1, borderTopColor: theme.border }]}
          >
            <Text style={{ color: status === 'connecting' ? theme.muted : theme.accent, fontWeight: '600' }}>
              {status === 'connected' ? t.settings.disconnect : t.settings.connect}
            </Text>
          </Pressable>
        </View>
        <Text style={[styles.footnote, { color: theme.muted }]}>{t.settings.connectionFootnote}</Text>
      </View>

      <View style={styles.section}>
        <SectionTitle>{t.settings.data}</SectionTitle>
        <View style={groupStyle}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert(t.settings.reset, t.settings.resetBody, [
                { text: t.common.cancel, style: 'cancel' },
                {
                  text: t.settings.resetConfirm,
                  style: 'destructive',
                  onPress: () => {
                    void clearPersistentState();
                    setMode('system');
                    setLanguage('system');
                  },
                },
              ])
            }
            style={styles.row}
          >
            <Text style={{ color: theme.danger }}>{t.settings.reset}</Text>
          </Pressable>
        </View>
        <Text style={[styles.footnote, { color: theme.muted }]}>{t.settings.dataFootnote}</Text>
      </View>

      <View style={styles.section}>
        <SectionTitle>{t.settings.about}</SectionTitle>
        <View style={groupStyle}>
          <InfoRow label={t.settings.version} value={Constants.expoConfig?.version ?? '—'} />
        </View>
      </View>
    </Screen>
  );
}

function RadioGroup<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: { value: T; label: string; hint: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityRole="radiogroup"
    >
      {options.map((option, i) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            onPress={() => {
              tapFeedback();
              onSelect(option.value);
            }}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
          >
            <View style={styles.rowText}>
              <Text style={{ color: theme.text, fontWeight: '600' }}>{option.label}</Text>
              <Text style={{ color: theme.muted, fontSize: 13 }}>{option.hint}</Text>
            </View>
            <View style={[styles.radio, { borderColor: isSelected ? theme.accent : theme.border }]}>
              {isSelected ? <View style={[styles.radioDot, { backgroundColor: theme.accent }]} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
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
