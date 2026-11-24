import type { Rank } from '@questlog/core';
import { create } from 'zustand';

export interface Point { x: number; y: number }
export interface Popup { id: number; text: string; color: string; crit: boolean; from: Point }
export interface Toast { id: number; icon: string; title: string; subtitle?: string }
export type Celebration = { kind: 'level'; level: number } | { kind: 'rank'; rank: Rank };

let n = 0;

/** Transient visual-effect state (never persisted). */
export const useFx = create<{
  popups: Popup[];
  toasts: Toast[];
  celebrations: Celebration[];
  pushPopup(p: Omit<Popup, 'id'>): void;
  removePopup(id: number): void;
  pushToast(t: Omit<Toast, 'id'>): void;
  removeToast(id: number): void;
  pushCelebration(c: Celebration): void;
  shiftCelebration(): void;
}>((set) => ({
  popups: [],
  toasts: [],
  celebrations: [],
  pushPopup: (p) => set((s) => ({ popups: [...s.popups, { ...p, id: ++n }] })),
  removePopup: (id) => set((s) => ({ popups: s.popups.filter((p) => p.id !== id) })),
  pushToast: (t) => set((s) => ({ toasts: [...s.toasts, { ...t, id: ++n }] })),
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  pushCelebration: (c) => set((s) => ({ celebrations: [...s.celebrations, c] })),
  shiftCelebration: () => set((s) => ({ celebrations: s.celebrations.slice(1) })),
}));

/** Screen positions used to fly "+XP" from a checkbox into the XP bar. */
export const anchors = {
  xpBar: { x: 120, y: 80 } as Point,
  lastTap: null as Point | null,
};
