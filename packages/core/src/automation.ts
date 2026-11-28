import type { SensorMetric } from './history';
import type { HomeState, HomeStore } from './store';
import { isSwitchable } from './types';

/** Switch one device on or off. */
export interface PowerAction {
  deviceId: string;
  on: boolean;
}

/** A named set of actions run with one tap, e.g. "Good night". */
export interface Scene {
  id: string;
  name: string;
  actions: PowerAction[];
}

/** "When <sensor> <metric> goes above/below <value>, switch <device>." */
export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  when: { sensorId: string; metric: SensorMetric; op: 'above' | 'below'; value: number };
  then: PowerAction;
}

export const DEFAULT_SCENES: Scene[] = [
  {
    id: 'evening',
    name: 'Akşam',
    actions: [
      { deviceId: 'living-light', on: true },
      { deviceId: 'kitchen-light', on: true },
    ],
  },
  {
    id: 'morning-coffee',
    name: 'Sabah kahvesi',
    actions: [
      { deviceId: 'kitchen-light', on: true },
      { deviceId: 'kitchen-plug', on: true },
    ],
  },
  {
    id: 'good-night',
    name: 'İyi geceler',
    actions: [
      { deviceId: 'living-light', on: false },
      { deviceId: 'kitchen-light', on: false },
      { deviceId: 'kitchen-plug', on: false },
      { deviceId: 'bedroom-light', on: true },
    ],
  },
  {
    id: 'leave-home',
    name: 'Evden çıkış',
    actions: [
      { deviceId: 'living-light', on: false },
      { deviceId: 'kitchen-light', on: false },
      { deviceId: 'kitchen-plug', on: false },
      { deviceId: 'bedroom-light', on: false },
    ],
  },
];

export const DEFAULT_RULES: AutomationRule[] = [
  {
    id: 'warm-living-room',
    name: 'Salon ısınınca tavan lambasını kapat',
    enabled: false,
    when: { sensorId: 'living-climate', metric: 'temperature', op: 'above', value: 23 },
    then: { deviceId: 'living-light', on: false },
  },
];

/** Actions from the scene that would actually change something right now. */
export function pendingActions(state: HomeState, actions: readonly PowerAction[]): PowerAction[] {
  return actions.filter((action) => {
    const device = state.devices[action.deviceId];
    return device != null && isSwitchable(device) && device.on !== action.on;
  });
}

/** True when every switchable device in the scene is already in the scene's state. */
export function isSceneActive(state: HomeState, scene: Scene): boolean {
  return scene.actions.length > 0 && pendingActions(state, scene.actions).length === 0;
}

/** Runs a scene, skipping devices that are already right. Resolves to the number of devices switched. */
export async function runScene(store: HomeStore, scene: Scene): Promise<number> {
  const todo = pendingActions(store.getState(), scene.actions);
  await Promise.all(todo.map((a) => store.setPower(a.deviceId, a.on)));
  return todo.length;
}

/** Whether the rule's condition holds for the latest sensor reading; null if there is no reading yet. */
export function ruleConditionMet(state: HomeState, rule: AutomationRule): boolean | null {
  const sensor = state.devices[rule.when.sensorId];
  if (!sensor || sensor.kind !== 'sensor') return null;
  const reading = sensor[rule.when.metric];
  if (reading == null) return null;
  return rule.when.op === 'above' ? reading > rule.when.value : reading < rule.when.value;
}

export type RuleFiredListener = (rule: AutomationRule, at: number) => void;

/**
 * Watches the store and runs a rule's action when its condition *becomes*
 * true (edge-triggered). A rule that stays true doesn't fire again, so the
 * user can still override the device by hand; it re-arms once the condition
 * turns false.
 */
export class AutomationEngine {
  private rules: AutomationRule[] = [];
  private lastMet = new Map<string, boolean>();
  private unsubscribe: (() => void) | null = null;

  constructor(
    private readonly store: HomeStore,
    private readonly onFired: RuleFiredListener = () => {},
  ) {}

  setRules(rules: AutomationRule[]) {
    this.rules = rules;
    // Forget rules that were removed or switched off, so turning one back on
    // starts fresh instead of firing on a stale edge.
    const active = new Set(rules.filter((r) => r.enabled).map((r) => r.id));
    for (const id of this.lastMet.keys()) if (!active.has(id)) this.lastMet.delete(id);
    this.evaluate();
  }

  start() {
    this.unsubscribe ??= this.store.subscribe(() => this.evaluate());
    this.evaluate();
  }

  stop() {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  private evaluate() {
    if (!this.unsubscribe) return;
    const state = this.store.getState();
    if (state.status !== 'connected') return;

    for (const rule of this.rules) {
      if (!rule.enabled) continue;
      const met = ruleConditionMet(state, rule);
      if (met == null) continue;

      const wasMet = this.lastMet.get(rule.id);
      this.lastMet.set(rule.id, met);
      // First observation only records the baseline: enabling a rule while it's
      // already true shouldn't flip devices unexpectedly.
      if (wasMet === undefined || wasMet || !met) continue;

      if (pendingActions(state, [rule.then]).length > 0) {
        void this.store.setPower(rule.then.deviceId, rule.then.on);
      }
      this.onFired(rule, Date.now());
    }
  }
}
