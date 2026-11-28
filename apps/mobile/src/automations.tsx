import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AutomationEngine, DEFAULT_RULES, type AutomationRule, type HomeState } from '@smart-home/core';
import { useHomeStore } from '@smart-home/core/react';
import { tapFeedback } from './haptics';
import { usePersistentState } from './hooks/usePersistentState';

type AutomationsContextValue = {
  rules: AutomationRule[];
  /** Time each rule last fired in this session, by rule id. */
  lastFired: Record<string, number>;
  addRule: (rule: AutomationRule) => void;
  setEnabled: (id: string, enabled: boolean) => void;
  removeRule: (id: string) => void;
};

const AutomationsContext = createContext<AutomationsContextValue | null>(null);

/** Light structural check so a corrupted or outdated save can't crash the engine. */
function isRuleList(value: unknown): value is AutomationRule[] {
  return (
    Array.isArray(value) &&
    value.every(
      (r) =>
        typeof r?.id === 'string' &&
        typeof r?.name === 'string' &&
        typeof r?.enabled === 'boolean' &&
        typeof r?.when?.sensorId === 'string' &&
        (r.when.metric === 'temperature' || r.when.metric === 'humidity') &&
        (r.when.op === 'above' || r.when.op === 'below') &&
        typeof r.when.value === 'number' &&
        typeof r?.then?.deviceId === 'string' &&
        typeof r.then.on === 'boolean',
    )
  );
}

/**
 * Owns the user's automation rules (saved on the device) and the engine that
 * runs them. Lives at the app root so rules keep working on every screen.
 */
export function AutomationsProvider({ children }: { children: ReactNode }) {
  const store = useHomeStore();
  const [rules, setRules] = usePersistentState<AutomationRule[]>('automationRules', DEFAULT_RULES, isRuleList);
  const [lastFired, setLastFired] = useState<Record<string, number>>({});

  const engineRef = useRef<AutomationEngine | null>(null);
  useEffect(() => {
    const engine = new AutomationEngine(store, (rule, at) => {
      tapFeedback();
      setLastFired((prev) => ({ ...prev, [rule.id]: at }));
    });
    engineRef.current = engine;
    engine.start();
    return () => engine.stop();
  }, [store]);

  useEffect(() => {
    engineRef.current?.setRules(rules);
  }, [rules]);

  const value = useMemo<AutomationsContextValue>(
    () => ({
      rules,
      lastFired,
      addRule: (rule) => setRules([...rules, rule]),
      setEnabled: (id, enabled) => setRules(rules.map((r) => (r.id === id ? { ...r, enabled } : r))),
      removeRule: (id) => setRules(rules.filter((r) => r.id !== id)),
    }),
    [rules, lastFired, setRules],
  );

  return <AutomationsContext.Provider value={value}>{children}</AutomationsContext.Provider>;
}

export function useAutomations() {
  const ctx = useContext(AutomationsContext);
  if (!ctx) throw new Error('useAutomations must be used inside <AutomationsProvider>');
  return ctx;
}

const METRIC_TEXT = { temperature: 'sıcaklığı', humidity: 'nemi' } as const;

/** Human sentence for a rule, e.g. "Salon sıcaklığı 23°C'nin üstüne çıkınca Tavan Lambası kapanır". */
export function describeRule(rule: AutomationRule, state: HomeState): string {
  const sensor = state.devices[rule.when.sensorId];
  const device = state.devices[rule.then.deviceId];
  const room = state.rooms.find((r) => r.id === sensor?.roomId)?.name ?? sensor?.name ?? 'Sensör';
  const value = rule.when.metric === 'temperature' ? `${rule.when.value}°C` : `%${rule.when.value}`;
  const edge = rule.when.op === 'above' ? 'üstüne çıkınca' : 'altına inince';
  const action = rule.then.on ? 'açılır' : 'kapanır';
  return `${room} ${METRIC_TEXT[rule.when.metric]} ${value} ${edge} ${device?.name ?? 'cihaz'} ${action}.`;
}
