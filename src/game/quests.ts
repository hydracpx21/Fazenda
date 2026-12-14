import type { Stats } from './store';

export interface QuestDef {
  id: string;
  title: string;
  icon: string;
  target: number;
  reward: number;
  stat: keyof Stats | 'level';
}

export const QUESTS: QuestDef[] = [
  { id: 'q_till', title: 'Cultive 4 terrenos', icon: '🪴', target: 4, reward: 25, stat: 'tilled' },
  { id: 'q_plant', title: 'Plante 5 sementes', icon: '🌱', target: 5, reward: 30, stat: 'planted' },
  { id: 'q_water', title: 'Regue 4 plantações', icon: '💧', target: 4, reward: 30, stat: 'watered' },
  { id: 'q_harvest', title: 'Colha 3 plantações', icon: '🧺', target: 3, reward: 45, stat: 'harvested' },
  { id: 'q_build', title: 'Construa 6 peças', icon: '🧱', target: 6, reward: 60, stat: 'built' },
  { id: 'q_wood', title: 'Colete 40 madeiras', icon: '🪵', target: 40, reward: 55, stat: 'wood' },
  { id: 'q_sell', title: 'Venda 8 colheitas', icon: '💰', target: 8, reward: 90, stat: 'sold' },
  { id: 'q_level', title: 'Alcance o nível 3', icon: '⭐', target: 3, reward: 150, stat: 'level' },
  { id: 'q_harvest2', title: 'Colha 15 plantações', icon: '🚜', target: 15, reward: 220, stat: 'harvested' },
  { id: 'q_build2', title: 'Construa 20 peças', icon: '🏰', target: 20, reward: 260, stat: 'built' },
  { id: 'q_stone', title: 'Minere 30 pedras', icon: '🪨', target: 30, reward: 200, stat: 'stone' },
];

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  cost: number;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'boots', name: 'Botas de Fazendeiro', desc: '+18% de velocidade ao andar', icon: '👟', cost: 150 },
  { id: 'can', name: 'Regador Turbo', desc: 'Culturas crescem 25% mais rápido', icon: '💦', cost: 220 },
  { id: 'axe', name: 'Machado Afiado', desc: '+60% de madeira por árvore', icon: '🪓', cost: 260 },
  { id: 'gloves', name: 'Luvas de Colheita', desc: '+1 item em cada colheita', icon: '🧤', cost: 340 },
  { id: 'backpack', name: 'Mochila do Mercador', desc: '+20% no preço de venda', icon: '🎒', cost: 420 },
  { id: 'sprinkler', name: 'Aspersor Mágico', desc: 'Rega automática ao plantar', icon: '🌧️', cost: 560 },
];
