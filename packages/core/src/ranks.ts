export interface Rank {
  key: string;
  name: string;
  minLevel: number;
  color: string; // primary neon accent
  glow: string; // secondary accent
  badge: string;
}

/** A new rank every 5 levels. */
export const RANKS: Rank[] = [
  { key: 'bronze', name: 'Bronze', minLevel: 1, color: '#FF9F43', glow: '#CD7F32', badge: '🥉' },
  { key: 'silver', name: 'Silver', minLevel: 5, color: '#C8D6E5', glow: '#8395A7', badge: '🥈' },
  { key: 'gold', name: 'Gold', minLevel: 10, color: '#FECA57', glow: '#F6B93B', badge: '🥇' },
  { key: 'platinum', name: 'Platinum', minLevel: 15, color: '#48DBFB', glow: '#0ABDE3', badge: '💠' },
  { key: 'diamond', name: 'Diamond', minLevel: 20, color: '#54A0FF', glow: '#A29BFE', badge: '💎' },
  { key: 'master', name: 'Master', minLevel: 25, color: '#FF6BCB', glow: '#C56CF0', badge: '👑' },
  { key: 'legend', name: 'Legend', minLevel: 30, color: '#1DD1A1', glow: '#FF6B6B', badge: '🐉' },
];

export function rankForLevel(level: number): Rank {
  let r = RANKS[0];
  for (const rank of RANKS) if (level >= rank.minLevel) r = rank;
  return r;
}

export function rankIndex(level: number): number {
  return RANKS.indexOf(rankForLevel(level));
}
