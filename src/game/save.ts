import type { Stats } from './store';

export const SAVE_KEY = 'brick-farm-save-v1';

export interface SaveData {
  v: 1;
  seed: number;
  player: { x: number; z: number; yaw: number };
  coins: number;
  wood: number;
  stone: number;
  level: number;
  xp: number;
  xpNext: number;
  inventory: Record<string, number>;
  seeds: Record<string, number>;
  stats: Stats;
  claimed: string[];
  upgrades: Record<string, boolean>;
  farm: Array<{ gx: number; gz: number; watered: boolean; crop: string | null; growth: number; ready: boolean }>;
  builds: Array<{ t: 'wall' | 'floor' | 'ramp'; x: number; z: number; y: number; r: number; m: 'wood' | 'stone' }>;
  world: { deadTrees: number[]; deadRocks: number[] };
  clock: number;
  day: number;
  settings: { sound: boolean; quality: 'high' | 'low' };
  hintSeen: boolean;
}

export function hasSave(): boolean {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data || data.v !== 1 || typeof data.seed !== 'number') return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export const SETTINGS_KEY = 'brick-farm-settings-v1';

export function loadSettings(): { sound: boolean; quality: 'high' | 'low' } {
  const fallbackQuality: 'high' | 'low' =
    typeof window !== 'undefined' && (window.innerWidth < 820 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent))
      ? 'low'
      : 'high';
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const s = JSON.parse(raw) as { sound?: boolean; quality?: 'high' | 'low' };
      return { sound: s.sound !== false, quality: s.quality === 'low' ? 'low' : s.quality === 'high' ? 'high' : fallbackQuality };
    }
  } catch {
    /* ignore */
  }
  return { sound: true, quality: fallbackQuality };
}

export function storeSettings(settings: { sound: boolean; quality: 'high' | 'low' }) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}
