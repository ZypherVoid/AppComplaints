import { rankForLevel, type Difficulty } from '@questlog/core';

export const colors = {
  bg: '#0B0B14',
  card: '#151526',
  cardHi: '#1F1F38',
  border: '#2A2A48',
  text: '#F5F5FF',
  muted: '#8A8AB0',
  danger: '#FF5370',
  good: '#2EE59D',
  gold: '#FFD452',
};

export const difficultyColor: Record<Difficulty, string> = {
  trivial: '#8A8AB0',
  easy: '#2EE59D',
  medium: '#48DBFB',
  hard: '#FF9F43',
  epic: '#FF4DDB',
};

export const fonts = {
  display: 'LilitaOne_400Regular',
};

/** Neon accent follows the player's rank. */
export const accentFor = (level: number) => rankForLevel(level).color;
