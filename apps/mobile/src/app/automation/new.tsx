import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  isSwitchable,
  type AutomationRule,
  type Device,
  type HomeState,
  type SensorDevice,
  type SensorMetric,
  type SwitchableDevice,
} from '@smart-home/core';
import { useHome } from '@smart-home/core/react';
import { describeRule, useAutomations } from '../../automations';
import { tapFeedback } from '../../haptics';
import { useT } from '../../i18n';
import { useTheme } from '../../theme';

const STEP: Record<SensorMetric, number> = { temperature: 0.5, humidity: 1 };
const DEFAULT_VALUE: Record<SensorMetric, number> = { temperature: 24, humidity: 50 };

function allDevices(s: HomeState): Device[] {
  return s.deviceOrder.map((id) => s.devices[id]).filter((d): d is Device => !!d);
}
const selectSensors = (s: HomeState) => allDevices(s).filter((d): d is SensorDevice => d.kind === 'sensor');
const selectSwitchable = (s: HomeState) => allDevices(s).filter(isSwitchable);

export default function NewAutomationScreen() {
  const { theme } = useTheme();
  const { t } = useT();
  const { addRule } = useAutomations();
  const state = useHome((s) => s);
  const sensors = useHome(selectSensors);
  const switchable = useHome(selectSwitchable);

  const [sensorId, setSensorId] = useState(sensors[0]?.id ?? '');
  const [metric, setMetric] = useState<SensorMetric>('temperature');
  const [op, setOp] = useState<'above' | 'below'>('above');
  const [value, setValue] = useState(DEFAULT_VALUE.temperature);
  const [deviceId, setDeviceId] = useState(switchable[0]?.id ?? '');
  const [on, setOn] = useState(true);
  const [name, setName] = useState('');

  const draft: AutomationRule = {
    id: `rule-${Date.now()}`,
    name: name.trim() || t.newRule.defaultName,
    enabled: true,
    when: { sensorId, metric, op, value },
    then: { deviceId, on },
  };
  const canSave = sensorId !== '' && deviceId !== '';
  const unit = metric === 'temperature' ? '°C' : '%';

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Field label={t.newRule.sensor}>
        <Chips
          options={sensors.map((s) => ({ value: s.id, label: s.name }))}
          selected={sensorId}
          onSelect={setSensorId}
        />
      </Field>

      <Field label={t.newRule.condition}>
        <Chips
          options={[
            { value: 'temperature', label: t.chart.metric.temperature },
            { value: 'humidity', label: t.chart.metric.humidity },
          ]}
          selected={metric}
          onSelect={(m) => {
            setMetric(m as SensorMetric);
            setValue(DEFAULT_VALUE[m as SensorMetric]);
          }}
        />
        <Chips
          options={[
            { value: 'above', label: t.newRule.above },
            { value: 'below', label: t.newRule.below },
          ]}
          selected={op}
          onSelect={(o) => setOp(o as 'above' | 'below')}
        />
        <View style={[styles.stepper, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <StepButton icon="remove" label={t.newRule.decrease} onPress={() => setValue((v) => round(v - STEP[metric]))} />
          <Text
            accessibilityRole="adjustable"
            accessibilityLabel={t.newRule.threshold(`${value}${unit}`)}
            style={[styles.stepValue, { color: theme.text }]}
          >
            {metric === 'temperature' ? `${value.toFixed(1)}°C` : `%${value}`}
          </Text>
          <StepButton icon="add" label={t.newRule.increase} onPress={() => setValue((v) => round(v + STEP[metric]))} />
        </View>
      </Field>

      <Field label={t.newRule.action}>
        <Chips
          options={switchable.map((d: SwitchableDevice) => ({ value: d.id, label: d.name }))}
          selected={deviceId}
          onSelect={setDeviceId}
        />
        <Chips
          options={[
            { value: 'on', label: t.newRule.turnOn },
            { value: 'off', label: t.newRule.turnOff },
          ]}
          selected={on ? 'on' : 'off'}
          onSelect={(v) => setOn(v === 'on')}
        />
      </Field>

      <Field label={t.newRule.name}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t.newRule.namePlaceholder}
          placeholderTextColor={theme.muted}
          style={[styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}
        />
      </Field>

      <View style={[styles.preview, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}>
        <Text style={{ color: theme.text }}>{canSave ? describeRule(draft, state, t) : t.newRule.pickFirst}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={!canSave}
        onPress={() => {
          tapFeedback();
          addRule(draft);
          router.back();
        }}
        style={[styles.save, { backgroundColor: canSave ? theme.accent : theme.border }]}
      >
        <Text style={styles.saveText}>{t.newRule.save}</Text>
      </Pressable>
    </ScrollView>
  );
}

const round = (v: number) => Math.round(v * 10) / 10;

function Field({ label, children }: { label: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.muted }]}>{label}</Text>
      {children}
    </View>
  );
}

function Chips({
  options,
  selected,
  onSelect,
}: {
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((o) => {
        const isSelected = o.value === selected;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(o.value)}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? theme.accentSoft : theme.surface,
                borderColor: isSelected ? theme.accent : theme.border,
              },
            ]}
          >
            <Text style={{ color: theme.text, fontWeight: isSelected ? '600' : '400' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function StepButton({ icon, label, onPress }: { icon: 'add' | 'remove'; label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.stepButton}>
      <Ionicons name={icon} size={22} color={theme.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 20, paddingBottom: 48 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
  },
  stepButton: { padding: 8 },
  stepValue: { fontSize: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  input: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 16 },
  preview: { borderWidth: 1, borderRadius: 12, padding: 14 },
  save: { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
