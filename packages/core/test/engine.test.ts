import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS, applyTasks, completeTask, createTask, deriveProfile, evaluateQuest,
  generateDailyQuests, isCritical, topTasks, uncompleteTask, type GameState, type Task,
} from '../src';

// Find ids that do / don't crit so tests are deterministic.
const nonCritId = (p: string) => { let i = 0; while (isCritical(`${p}${i}`)) i++; return `${p}${i}`; };
const critId = () => { let i = 0; while (!isCritical(`c${i}`)) i++; return `c${i}`; };

const at = (h: number, m = 0, day = 24) => new Date(2026, 10, day, h, m); // local time
const empty: GameState = { tasks: [], quests: [], achievements: [], seed: 'user-1' };

describe('engine', () => {
  it('completing a task awards XP with streak + combo', () => {
    const a = createTask({ id: nonCritId('a'), title: 'A', difficulty: 'medium' }, at(9));
    const b = createTask({ id: nonCritId('b'), title: 'B', difficulty: 'medium' }, at(9));
    let tasks: Task[] = [a, b];
    tasks = tasks.map((t) => (t.id === a.id ? completeTask(tasks, a.id, at(10)) : t));
    expect(tasks[0]).toMatchObject({ combo: 1, xpAwarded: 26 }); // 25 * 1.05 (1-day streak)
    tasks = tasks.map((t) => (t.id === b.id ? completeTask(tasks, b.id, at(10, 20)) : t));
    expect(tasks[1]).toMatchObject({ combo: 2, xpAwarded: 29 }); // 25 * 1.05 * 1.1 = 28.9
  });

  it('crit doubles xp', () => {
    const t = createTask({ id: critId(), title: 'Lucky', difficulty: 'hard' }, at(9));
    const done = completeTask([t], t.id, at(12));
    expect(done.crit).toBe(true);
    expect(done.xpAwarded).toBe(105); // 50 * 1.05 * 2
  });

  it('unchecking removes exactly the awarded xp', () => {
    const t = createTask({ id: nonCritId('u'), title: 'Epic', difficulty: 'epic' }, at(9));
    const r1 = applyTasks(empty, [completeTask([t], t.id, at(10))], at(10));
    expect(r1.profile.xp).toBeGreaterThanOrEqual(105);
    expect(r1.events.find((e) => e.type === 'levelUp')).toEqual({ type: 'levelUp', level: 2 });
    expect(r1.events.some((e) => e.type === 'achievement' && e.key === 'first_epic')).toBe(true);

    const r2 = applyTasks(r1.state, [uncompleteTask(r1.state.tasks[0], at(11))], at(11));
    expect(r2.profile.xp).toBe(0);
    expect(r2.events[0]).toMatchObject({ type: 'xpLost', amount: 105 });
    // achievements are kept, but cannot be re-earned for more events
    expect(r2.state.achievements.length).toBe(r1.state.achievements.length);
  });

  it('streak in profile comes from completion days', () => {
    const mk = (id: string, day: number) => ({
      ...createTask({ id, title: id, difficulty: 'easy' }, at(8, 0, day)),
      completedAt: at(12, 0, day).toISOString(),
      xpAwarded: 10,
    });
    const p = deriveProfile({ tasks: [mk('1', 21), mk('2', 22), mk('3', 23)], quests: [] }, '2026-11-24');
    expect(p.streak.current).toBe(3);
    expect(p.xp).toBe(30);
  });

  it('generates 3 distinct deterministic daily quests', () => {
    const q1 = generateDailyQuests('2026-11-24', 'u');
    expect(q1).toHaveLength(3);
    expect(new Set(q1.map((q) => q.type)).size).toBe(3);
    expect(generateDailyQuests('2026-11-24', 'u')).toEqual(q1);
  });

  it('quest progress is derived and rolls back on uncheck', () => {
    const quest = { id: 'q', date: '2026-11-24', type: 'before_9am' as const, target: 1, progress: 0, completed: false, bonusXp: 25 };
    const t = { ...createTask({ id: 'x', title: 'x', difficulty: 'easy' }, at(7)), completedAt: at(8).toISOString() };
    expect(evaluateQuest(quest, [t]).completed).toBe(true);
    expect(evaluateQuest(quest, [{ ...t, completedAt: null }]).completed).toBe(false);
    expect(evaluateQuest(quest, [{ ...t, completedAt: at(10).toISOString() }]).completed).toBe(false);
  });

  it('applyTasks creates today quests and emits questComplete', () => {
    const state: GameState = { ...empty, seed: 's' };
    const r0 = applyTasks(state, [], at(6));
    expect(r0.state.quests).toHaveLength(3);
    const tasks = Array.from({ length: 6 }, (_, i) => createTask({ id: nonCritId(`t${i}-`), title: `${i}`, difficulty: 'epic' }, at(6)));
    let cur = tasks;
    for (const [i, t] of tasks.entries()) cur = cur.map((x) => (x.id === t.id ? completeTask(cur, t.id, at(6, i * 5)) : x));
    const r1 = applyTasks(r0.state, cur, at(7));
    // 6 epic tasks before 9am in a combo chain satisfies every possible quest
    expect(r1.events.filter((e) => e.type === 'questComplete')).toHaveLength(3);
    expect(r1.events.some((e) => e.type === 'achievement' && e.key === 'perfect_day')).toBe(true);
  });

  it('has at least 30 unique achievements', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ACHIEVEMENTS.map((a) => a.key)).size).toBe(ACHIEVEMENTS.length);
  });
});

describe('topTasks', () => {
  it('prioritises due/overdue, then due date, then difficulty', () => {
    const mk = (id: string, difficulty: any, dueDate: string | null, done = false) => ({
      ...createTask({ id, title: id, difficulty, dueDate }, at(8)),
      completedAt: done ? at(9).toISOString() : null,
    });
    const tasks = [
      mk('later-epic', 'epic', '2026-12-01'),
      mk('nodue-hard', 'hard', null),
      mk('today-easy', 'easy', '2026-11-24'),
      mk('overdue-trivial', 'trivial', '2026-11-20'),
      mk('done', 'epic', '2026-11-24', true),
    ];
    expect(topTasks(tasks, '2026-11-24').map((t) => t.id)).toEqual(['overdue-trivial', 'today-easy', 'later-epic']);
  });
});
