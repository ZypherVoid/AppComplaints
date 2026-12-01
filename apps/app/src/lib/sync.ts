import { deriveProfile, localDateKey, type DailyQuest, type Task, type UnlockedAchievement } from '@questlog/core';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { useGame } from '../store/game';
import { supabase } from './supabase';

// ---- row mapping (snake_case in Postgres) ----
const taskToRow = (t: Task, userId: string) => ({
  id: t.id,
  user_id: userId,
  title: t.title,
  notes: t.notes ?? null,
  difficulty: t.difficulty,
  xp_value: t.xpValue,
  xp_awarded: t.xpAwarded ?? 0,
  is_crit: !!t.crit,
  combo: t.combo ?? null,
  due_date: t.dueDate ?? null,
  completed_at: t.completedAt ?? null,
  created_at: t.createdAt,
  updated_at: t.updatedAt,
  deleted: !!t.deleted,
});
const rowToTask = (r: any): Task => ({
  id: r.id,
  title: r.title,
  notes: r.notes,
  difficulty: r.difficulty,
  xpValue: r.xp_value,
  xpAwarded: r.xp_awarded,
  crit: r.is_crit,
  combo: r.combo ?? undefined,
  dueDate: r.due_date,
  completedAt: r.completed_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deleted: r.deleted,
});
const questToRow = (q: DailyQuest, userId: string) => ({
  id: q.id, user_id: userId, date: q.date, type: q.type, target: q.target,
  progress: q.progress, completed: q.completed, bonus_xp: q.bonusXp,
});
const rowToQuest = (r: any): DailyQuest => ({
  id: r.id, date: r.date, type: r.type, target: r.target, progress: r.progress, completed: r.completed, bonusXp: r.bonus_xp,
});
const rowToAch = (r: any): UnlockedAchievement => ({ key: r.key, unlockedAt: r.unlocked_at });

let running: Promise<void> | null = null;

/** Push the outbox, then pull anything newer than our last pull. Safe to call often. */
export function syncNow(): Promise<void> {
  if (!running) running = doSync().catch((e) => console.warn('sync failed (will retry)', e?.message ?? e)).finally(() => (running = null));
  return running;
}

async function doSync() {
  const s = useGame.getState();
  if (!supabase || !s.userId) return;
  const uid = s.userId;
  const sent = { tasks: [...s.outbox.tasks], quests: [...s.outbox.quests], achievements: [...s.outbox.achievements] };

  const tasks = s.tasks.filter((t) => sent.tasks.includes(t.id)).map((t) => taskToRow(t, uid));
  const quests = s.quests.filter((q) => sent.quests.includes(q.id)).map((q) => questToRow(q, uid));
  const ach = s.achievements
    .filter((a) => sent.achievements.includes(a.key))
    .map((a) => ({ user_id: uid, key: a.key, unlocked_at: a.unlockedAt }));

  if (tasks.length) throwIf(await supabase.from('tasks').upsert(tasks));
  if (quests.length) throwIf(await supabase.from('daily_quests').upsert(quests, { onConflict: 'user_id,id' }));
  if (ach.length) throwIf(await supabase.from('achievements').upsert(ach, { onConflict: 'user_id,key', ignoreDuplicates: true }));

  // Pull by server-side synced_at so device clock skew can't hide rows.
  const since = s.lastPulledAt ?? '1970-01-01T00:00:00Z';
  const [rt, rq, ra] = await Promise.all([
    supabase.from('tasks').select('*').gt('synced_at', since),
    supabase.from('daily_quests').select('*').gt('synced_at', since),
    supabase.from('achievements').select('*'),
  ]);
  throwIf(rt); throwIf(rq); throwIf(ra);
  const maxSynced = [...(rt.data ?? []), ...(rq.data ?? [])].reduce((m, r: any) => (r.synced_at > m ? r.synced_at : m), since);

  useGame.getState().mergeRemote({
    tasks: (rt.data ?? []).map(rowToTask),
    quests: (rq.data ?? []).map(rowToQuest),
    achievements: (ra.data ?? []).map(rowToAch),
  });
  useGame.getState().markPushed(sent, maxSynced);
  await pushProfile();
}

/** Denormalized profile row (used by the leaderboard and other devices' quick reads). */
async function pushProfile() {
  const s = useGame.getState();
  if (!supabase || !s.userId) return;
  const p = deriveProfile(s, localDateKey(new Date()));
  await supabase.from('profiles').update({
    xp: p.xp,
    level: p.level.level,
    rank: p.rank.key,
    streak: p.streak.current,
    longest_streak: p.streak.longest,
    last_active_date: s.tasks.reduce<string | null>((m, t) => (t.completedAt && (!m || t.completedAt > m) ? t.completedAt : m), null)?.slice(0, 10) ?? null,
    freezes_left: p.streak.freezesLeft,
    leaderboard_opt_in: s.settings.leaderboardOptIn,
  }).eq('id', s.userId);
}

function throwIf(res: { error: any }) {
  if (res.error) throw res.error;
}

const hasRow = (r: any) => !!r && typeof r === 'object' && 'id' in r;

let channel: RealtimeChannel | null = null;

/** Live updates from other devices. */
export function subscribeRealtime(userId: string | null) {
  if (!supabase) return;
  if (channel) supabase.removeChannel(channel);
  channel = null;
  if (!userId) return;
  const merge = useGame.getState().mergeRemote;
  const filter = `user_id=eq.${userId}`;
  channel = supabase
    .channel(`user-${userId}`)
    // DELETE events carry an empty `new` record, so only react to inserts/updates.
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter }, (p) => hasRow(p.new) && merge({ tasks: [rowToTask(p.new)] }))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_quests', filter }, (p) => hasRow(p.new) && merge({ quests: [rowToQuest(p.new)] }))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'achievements', filter }, (p) => merge({ achievements: [rowToAch(p.new)] }))
    .subscribe();
}
