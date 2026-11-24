import { deriveProfile, localDateKey, topTasks } from '@questlog/core';
import { Platform } from 'react-native';
import AndroidWidget from '../../modules/questlog-widget';
import { useGame } from '../store/game';

const APP_GROUP = 'group.app.questlog';
// Required lazily: the package touches the native `expo` global at import time.
const AppleTargets: typeof import('@bacons/apple-targets') | null =
  Platform.OS === 'ios' ? require('@bacons/apple-targets') : null;
const ios = AppleTargets ? new AppleTargets.ExtensionStorage(APP_GROUP) : null;
const isTauri = () => Platform.OS === 'web' && typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export function buildSnapshot() {
  const s = useGame.getState();
  const today = localDateKey(new Date());
  const p = deriveProfile(s, today);
  return {
    level: p.level.level,
    rank: p.rank.name,
    color: p.rank.color,
    xpInto: p.level.xpIntoLevel,
    xpNext: p.level.xpForNext,
    streak: p.streak.current,
    tasks: topTasks(s.tasks, today, 3).map((t) => ({ id: t.id, title: t.title, difficulty: t.difficulty, xp: t.xpValue })),
  };
}

let last = '';

/** Push the latest state to home-screen widgets / the desktop tray. Cheap if nothing changed. */
export async function updateWidgets() {
  const json = JSON.stringify(buildSnapshot());
  if (json === last) return;
  last = json;
  try {
    if (ios) {
      ios.set('snapshot', json);
      AppleTargets!.ExtensionStorage.reloadWidget();
    } else if (AndroidWidget) {
      await AndroidWidget.setSnapshot(json);
    } else if (isTauri()) {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('update_tray', { snapshot: json });
    }
  } catch (e) {
    console.warn('widget update failed', e);
  }
}

/** Apply completions that happened in a widget while the app was in the background. */
export function drainWidgetQueue() {
  let ids: string[] = [];
  if (ios) {
    const raw = ios.get('completionQueue');
    ios.remove('completionQueue');
    try { ids = raw ? JSON.parse(raw) : []; } catch {}
  } else if (AndroidWidget) {
    ids = AndroidWidget.takeCompletionQueue();
  }
  const { tasks, toggleTask } = useGame.getState();
  for (const id of new Set(ids)) {
    const t = tasks.find((x) => x.id === id);
    if (t && !t.completedAt && !t.deleted) toggleTask(id);
  }
}

/** Desktop tray: clicking a task in the tray menu completes it. */
export async function listenTray() {
  if (!isTauri()) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  return listen<string>('tray-complete', (e) => {
    const t = useGame.getState().tasks.find((x) => x.id === e.payload);
    if (t && !t.completedAt) useGame.getState().toggleTask(t.id);
  });
}
