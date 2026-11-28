import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { DEFAULT_SCENES, isSceneActive, runScene, type Scene } from '@smart-home/core';
import { useHome, useHomeStore } from '@smart-home/core/react';
import { describeRule, ruleName, useAutomations } from '../../automations';
import { cardStyles } from '../../components/cardStyles';
import { PressableScale } from '../../components/PressableScale';
import { Screen } from '../../components/Screen';
import { SectionTitle } from '../../components/SectionTitle';
import { tapFeedback } from '../../haptics';
import { useT } from '../../i18n';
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
  const { t } = useT();
  const { rules, lastFired, setEnabled, removeRule } = useAutomations();
  const state = useHome((s) => s);

  return (
    <Screen title={t.scenes.title}>
      <View style={styles.section}>
        <SectionTitle>{t.scenes.scenes}</SectionTitle>
        <View style={styles.grid}>
          {DEFAULT_SCENES.map((scene) => (
            <SceneButton key={scene.id} scene={scene} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.headerRow}>
          <SectionTitle>{t.scenes.automations}</SectionTitle>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => router.push('/automation/new')}
            style={styles.addButton}
          >
            <Ionicons name="add" size={18} color={theme.accent} />
            <Text style={{ color: theme.accent, fontWeight: '600' }}>{t.scenes.addRule}</Text>
          </Pressable>
        </View>

        {rules.length === 0 ? (
          <Text style={{ color: theme.muted }}>{t.scenes.noRules}</Text>
        ) : (
          <View style={[styles.group, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {rules.map((rule, i) => (
              <Pressable
                key={rule.id}
                accessibilityHint={t.scenes.deleteHint}
                onLongPress={() =>
                  Alert.alert(t.scenes.deleteTitle, t.scenes.deleteBody(ruleName(rule, t)), [
                    { text: t.common.cancel, style: 'cancel' },
                    { text: t.scenes.delete, style: 'destructive', onPress: () => removeRule(rule.id) },
                  ])
                }
                style={[styles.ruleRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}
              >
                <View style={styles.ruleText}>
                  <Text style={{ color: theme.text, fontWeight: '600' }}>{ruleName(rule, t)}</Text>
                  <Text style={{ color: theme.muted, fontSize: 13 }}>{describeRule(rule, state, t)}</Text>
                  {lastFired[rule.id] ? (
                    <Text style={{ color: theme.ok, fontSize: 12 }}>
                      {t.scenes.lastRun(
                        new Date(lastFired[rule.id]!).toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' }),
                      )}
                    </Text>
                  ) : null}
                </View>
                <Switch
                  accessibilityLabel={t.scenes.enabledLabel(ruleName(rule, t))}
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
        <Text style={[styles.footnote, { color: theme.muted }]}>{t.scenes.footnote}</Text>
      </View>
    </Screen>
  );
}

function SceneButton({ scene }: { scene: Scene }) {
  const { theme } = useTheme();
  const { t } = useT();
  const name = t.scenes.names[scene.id] ?? scene.name;
  const store = useHomeStore();
  const active = useHome((s) => isSceneActive(s, scene));
  const connected = useHome((s) => s.status === 'connected');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t.scenes.sceneLabel(name)}
      accessibilityState={{ selected: active, disabled: !connected }}
      accessibilityHint={t.scenes.sceneHint(scene.actions.length)}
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
      <Text style={[cardStyles.name, { color: theme.text }]}>{name}</Text>
      <Text style={{ color: theme.muted, fontSize: 13 }}>{active ? t.scenes.active : t.scenes.deviceCount(scene.actions.length)}</Text>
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
