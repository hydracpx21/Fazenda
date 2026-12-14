import type { PieceType, BuildMaterial } from './building';
import type { ToolKind } from './character';

export type { ToolKind, PieceType, BuildMaterial };

export interface Stats {
  tilled: number;
  planted: number;
  watered: number;
  harvested: number;
  built: number;
  wood: number;
  stone: number;
  sold: number;
}

export interface QuestState {
  id: string;
  title: string;
  icon: string;
  progress: number;
  target: number;
  reward: number;
  claimed: boolean;
}

export interface Toast {
  id: number;
  text: string;
  icon: string;
  kind: 'info' | 'success' | 'warn' | 'reward';
}

export interface Snapshot {
  phase: 'menu' | 'loading' | 'playing';
  coins: number;
  wood: number;
  stone: number;
  level: number;
  xp: number;
  xpNext: number;
  inventory: Record<string, number>;
  seeds: Record<string, number>;
  tool: ToolKind;
  seed: string;
  buildMode: boolean;
  buildPiece: PieceType;
  buildMaterial: BuildMaterial;
  buildRotation: number;
  clock: string;
  day: number;
  night: boolean;
  actionLabel: string;
  actionIcon: string;
  actionEnabled: boolean;
  targetKind: string;
  quests: QuestState[];
  toasts: Toast[];
  stats: Stats;
  upgrades: Record<string, boolean>;
  settings: { sound: boolean; quality: 'high' | 'low' };
  showShop: boolean;
  showQuests: boolean;
  showSell: boolean;
  showSettings: boolean;
  canContinue: boolean;
  hint: string;
  fps: number;
  locked: boolean;
}

export class UIStore {
  private state: Snapshot;
  private listeners = new Set<() => void>();
  private toastId = 1;

  constructor(initial: Snapshot) {
    this.state = initial;
  }

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  };

  getSnapshot = () => this.state;

  set(partial: Partial<Snapshot>) {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  emit() {
    for (const cb of this.listeners) cb();
  }

  toast(text: string, kind: Toast['kind'] = 'info', icon = '✨') {
    const t: Toast = { id: this.toastId++, text, icon, kind };
    this.state = { ...this.state, toasts: [...this.state.toasts, t].slice(-4) };
    this.emit();
    window.setTimeout(() => this.dismissToast(t.id), 3600);
  }

  dismissToast(id: number) {
    this.state = { ...this.state, toasts: this.state.toasts.filter((t) => t.id !== id) };
    this.emit();
  }
}

export function createInitialSnapshot(hasSave: boolean): Snapshot {
  return {
    phase: 'menu',
    coins: 0,
    wood: 0,
    stone: 0,
    level: 1,
    xp: 0,
    xpNext: 60,
    inventory: {},
    seeds: {},
    tool: 'hoe',
    seed: 'wheat',
    buildMode: false,
    buildPiece: 'wall',
    buildMaterial: 'wood',
    buildRotation: 0,
    clock: '07:30',
    day: 1,
    night: false,
    actionLabel: '',
    actionIcon: '',
    actionEnabled: false,
    targetKind: 'none',
    quests: [],
    toasts: [],
    stats: { tilled: 0, planted: 0, watered: 0, harvested: 0, built: 0, wood: 0, stone: 0, sold: 0 },
    upgrades: {},
    settings: { sound: true, quality: 'high' },
    showShop: false,
    showQuests: false,
    showSell: false,
    showSettings: false,
    canContinue: hasSave,
    hint: '',
    fps: 60,
    locked: false,
  };
}
