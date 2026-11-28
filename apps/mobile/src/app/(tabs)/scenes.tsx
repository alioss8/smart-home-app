import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { DEFAULT_SCENES, isSceneActive, runScene, type Scene } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { describeRule, useAutomations } from '../../automations';
import { cardStyles } from '../../components/cardStyles';
import { PressableScale } from '../../components/PressableScale';
import { Screen } from '../../components/Screen';
import { SectionTitle } from '../../components/SectionTitle';
import { tapFeedback } from '../../haptics';
import { useTheme } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const SCENE_ICONS: Record<string, IconName> = {
  evening: 'partly-sunny',
  'morning-coffee': 'cafe',
  'good-night': 'moon',
  'leave-home': 'exit',
};

export default function ScenesTab() {
  const { theme } = useTheme();
  const { rules, lastFired, setEnabled, removeRule } = useAutomations();
  const state = useHome((s) => s);

  return (
    <Screen title="Senaryolar">
      <View style={styles.section}>
        <SectionTitle>Sahneler</SectionTitle>
        <View style={styles.grid}>
          {DEFAULT_SCENES.map((scene) => (
            <SceneButton key={scene.id} scene={scene} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.headerRow}>
          <SectionTitle>Otomasyonlar</SectionTitle>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.push('/automation/new')}
            style={styles.addButton}
          >
            <Ionicons name="add" size={18} color={theme.accent} />
            <Text style={{ color: theme.accent, fontWeight: '600' }}>Kural ekle</Text>
          </Pressable>
        </View>

        {rules.length === 0 ? (
          <Text style={{ color: theme.muted }}>Henüz kural yok. "Kural ekle" ile ilkini oluştur.</Text>
        ) : (
          <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {rules.map((rule, i) => (
              <Pressable
                key={rule.id}
                accessibilityHint="Silmek için basılı tutun"
                onLongPress={() =>
                  Alert.alert('Kuralı sil', `"${rule.name}" silinsin mi?`, [
                    { text: 'Vazgeç', style: 'cancel' },
                    { text: 'Sil', style: 'destructive', onPress: () => removeRule(rule.id) },
                  ])
                }
                style={[styles.ruleRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
              >
                <View style={styles.ruleText}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{rule.name}</Text>
                  <Text style={{ color: theme.muted, fontSize: 13 }}>{describeRule(rule, state)}</Text>
                  {lastFired[rule.id] ? (
                    <Text style={{ color: theme.ok, fontSize: 12 }}>
                      Son çalışma{' '}
                      {new Date(lastFired[rule.id]!).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  ) : null}
                </View>
                <Switch
                  accessibilityLabel={`${rule.name} etkin`}
                  value={rule.enabled}
                  onValueChange={(enabled) => {
                    tapFeedback();
                    setEnabled(rule.id, enabled);
                  }}
                  trackColor={{ true: theme.accent, false: theme.border }}
                  thumbColor="#fff"
                />
              </Pressable>
            ))}
          </View>
        )}
        <Text style={[styles.footnote, { color: theme.muted }]}>
          Kurallar koşul gerçekleştiği anda bir kez çalışır. Cihazı elle değiştirirsen, koşul bitip yeniden başlayana kadar
          dokunmaz. Silmek için kurala basılı tut.
        </Text>
      </View>
    </Screen>
  );
}

function SceneButton({ scene }: { scene: Scene }) {
  const { theme } = useTheme();
  const store = useHomeStore();
  const active = useHome((s) => isSceneActive(s, scene));
  const connected = useHome((s) => s.status === 'connected');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${scene.name} sahnesi`}
      accessibilityState={{ selected: active, disabled: !connected }}
      accessibilityHint={`${scene.actions.length} cihazı ayarlar`}
      disabled={!connected}
      onPress={() => {
        tapFeedback();
        void runScene(store, scene);
      }}
      style={[
        cardStyles.card,
        styles.scene,
        {
          backgroundColor: active ? theme.accentSoft : theme.surface,
          borderColor: active ? theme.accent : theme.border,
          opacity: connected ? 1 : 0.5,
        },
      ]}
    >
      <Ionicons
        name={SCENE_ICONS[scene.id] ?? 'sparkles'}
        size={26}
        color={active ? theme.accent : theme.muted}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Text style={[cardStyles.name, { color: theme.text }]}>{scene.name}</Text>
      <Text style={{ color: theme.muted, fontSize: 13 }}>{active ? 'Etkin' : `${scene.actions.length} cihaz`}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  scene: { minHeight: 110 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  ruleText: { flex: 1, gap: 4 },
  footnote: { fontSize: 13, marginTop: 8, marginHorizontal: 4 },
});
