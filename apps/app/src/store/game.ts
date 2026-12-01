import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DIFFICULTY_XP, applyTasks, completeTask, createTask, deriveProfile, localDateKey, uncompleteTask,
  type DailyQuest, type Difficulty, type GameEvent, type GameState, type Task, type UnlockedAchievement,
} from '@questlog/core';
import { randomUUID } from 'expo-crypto';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Settings {
  sound: boolean;
  haptics: boolean;
  reminders: boolean;
  reminderTimes: string[]; // 'HH:MM', max 2
  leaderboardOptIn: boolean;
}

interface Outbox {
  tasks: string[];
  quests: string[];
  achievements: string[];
}

interface Store extends GameState {
  settings: Settings;
  userId: string | null;
  username: string | null;
  outbox: Outbox;
  lastPulledAt: string | null;
  events: GameEvent[]; // pending UI feedback
  addTask(input: { title: string; difficulty: Difficulty; notes?: string; dueDate?: string | null }): void;
  updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'notes' | 'difficulty' | 'dueDate'>>): void;
  toggleTask(id: string): void;
  deleteTask(id: string): void;
  refresh(): void;
  shiftEvent(): GameEvent | undefined;
  setSettings(patch: Partial<Settings>): void;
  setUser(userId: string | null, username?: string | null): void;
  mergeRemote(data: { tasks?: Task[]; quests?: DailyQuest[]; achievements?: UnlockedAchievement[] }): void;
  markPushed(outbox: Outbox, pulledAt?: string): void;
}

const uniq = (a: string[]) => [...new Set(a)];

/** Drops records without an id/title and fills missing timestamps, so one bad row can't crash the UI. */
export function cleanTasks(tasks: Task[]): Task[] {
  const now = new Date().toISOString();
  return (tasks ?? [])
    .filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
    .map((t) => {
      const createdAt = t.createdAt ?? t.updatedAt ?? t.completedAt ?? now;
      return { ...t, createdAt, updatedAt: t.updatedAt ?? createdAt, difficulty: t.difficulty ?? 'easy', xpValue: t.xpValue ?? 10 };
    });
}

export const useGame = create<Store>()(
  persist(
    (set, get) => {
      /** Run the game engine over a new task list and queue the resulting events. */
      const commit = (rawTasks: Task[], changedTaskIds: string[] = []) => {
        const tasks = cleanTasks(rawTasks);
        const s = get();
        const prevAch = new Set(s.achievements.map((a) => a.key));
        const res = applyTasks(s, tasks, new Date());
        const today = localDateKey(new Date());
        set({
          tasks: res.state.tasks,
          quests: res.state.quests,
          achievements: res.state.achievements,
          events: [...s.events, ...res.events],
          outbox: {
            tasks: uniq([...s.outbox.tasks, ...changedTaskIds]),
            quests: uniq([...s.outbox.quests, ...res.state.quests.filter((q) => q.date === today).map((q) => q.id)]),
            achievements: uniq([
              ...s.outbox.achievements,
              ...res.state.achievements.filter((a) => !prevAch.has(a.key)).map((a) => a.key),
            ]),
          },
        });
      };

      return {
        tasks: [],
        quests: [],
        achievements: [],
        seed: randomUUID(),
        settings: { sound: true, haptics: true, reminders: false, reminderTimes: ['09:00'], leaderboardOptIn: false },
        userId: null,
        username: null,
        outbox: { tasks: [], quests: [], achievements: [] },
        lastPulledAt: null,
        events: [],

        addTask(input) {
          const t = createTask({ id: randomUUID(), ...input, title: input.title.trim() }, new Date());
          commit([...get().tasks, t], [t.id]);
        },

        updateTask(id, patch) {
          const now = new Date().toISOString();
          commit(
            get().tasks.map((t) =>
              t.id !== id ? t : { ...t, ...patch, ...(patch.difficulty && !t.completedAt ? { xpValue: DIFFICULTY_XP[patch.difficulty] } : {}), updatedAt: now },
            ),
            [id],
          );
        },

        toggleTask(id) {
          const tasks = get().tasks;
          const now = new Date();
          commit(
            tasks.map((t) => (t.id !== id ? t : t.completedAt ? uncompleteTask(t, now) : completeTask(tasks, id, now))),
            [id],
          );
        },

        deleteTask(id) {
          const now = new Date().toISOString();
          commit(get().tasks.map((t) => (t.id === id ? { ...t, deleted: true, updatedAt: now } : t)), [id]);
        },

        refresh() {
          commit(get().tasks);
        },

        shiftEvent() {
          const [first, ...rest] = get().events;
          if (first) set({ events: rest });
          return first;
        },

        setSettings(patch) {
          set({ settings: { ...get().settings, ...patch } });
        },

        setUser(userId, username = null) {
          const s = get();
          if (userId && userId !== s.userId) {
            // Quests are seeded by user id so every device rolls the same ones.
            // Push everything we have locally to the new account.
            set({
              userId,
              username,
              seed: userId,
              quests: s.quests.filter((q) => q.date < localDateKey(new Date())),
              outbox: { tasks: s.tasks.map((t) => t.id), quests: [], achievements: s.achievements.map((a) => a.key) },
              lastPulledAt: null,
            });
            get().refresh();
          } else set({ userId, username: username ?? s.username });
        },

        mergeRemote({ tasks = [], quests = [], achievements = [] }) {
          const s = get();
          const byId = new Map(s.tasks.map((t) => [t.id, t]));
          for (const r of cleanTasks(tasks)) {
            const l = byId.get(r.id);
            if (!l || r.updatedAt > l.updatedAt) byId.set(r.id, r);
          }
          // Merge quests by id. If a day ends up with more than 3 (e.g. rolled offline
          // before login with a different seed), the server's set wins.
          const qMap = new Map(s.quests.map((q) => [q.id, q]));
          for (const q of quests) qMap.set(q.id, q);
          const remoteIds = new Set(quests.map((q) => q.id));
          const perDay = new Map<string, number>();
          for (const q of qMap.values()) perDay.set(q.date, (perDay.get(q.date) ?? 0) + 1);
          const mergedQuests = [...qMap.values()].filter((q) => (perDay.get(q.date) ?? 0) <= 3 || remoteIds.has(q.id));
          const ach = new Map(s.achievements.map((a) => [a.key, a]));
          for (const a of achievements) {
            const l = ach.get(a.key);
            if (!l || a.unlockedAt < l.unlockedAt) ach.set(a.key, a);
          }
          set({ quests: mergedQuests, achievements: [...ach.values()] });
          // Changes made on another device only celebrate level/rank ups here.
          const before = get().events;
          commit([...byId.values()]);
          const added = get().events.slice(before.length).filter((e) => e.type === 'levelUp' || e.type === 'rankUp');
          set({ events: [...before, ...added] });
        },

        markPushed(sent, pulledAt) {
          const o = get().outbox;
          set({
            outbox: {
              tasks: o.tasks.filter((id) => !sent.tasks.includes(id)),
              quests: o.quests.filter((id) => !sent.quests.includes(id)),
              achievements: o.achievements.filter((k) => !sent.achievements.includes(k)),
            },
            ...(pulledAt ? { lastPulledAt: pulledAt } : {}),
          });
        },
      };
    },
    {
      name: 'questlog',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ events, ...rest }) => rest,
      // Repair anything bad that was saved by an older version before the UI renders.
      merge: (persisted: any, current) => ({ ...current, ...persisted, tasks: cleanTasks(persisted?.tasks ?? current.tasks) }),
    },
  ),
);

export const visibleTasks = (tasks: Task[]) => tasks.filter((t) => !t.deleted);

export function useProfile() {
  const tasks = useGame((s) => s.tasks);
  const quests = useGame((s) => s.quests);
  return useMemo(() => deriveProfile({ tasks, quests }, localDateKey(new Date())), [tasks, quests]);
}
