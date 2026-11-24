import { achievementByKey } from '@questlog/core';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { haptic, playSound } from '../lib/feedback';
import { applyReminders } from '../lib/reminders';
import { supabase } from '../lib/supabase';
import { subscribeRealtime, syncNow } from '../lib/sync';
import { drainWidgetQueue, listenTray, updateWidgets } from '../lib/widgets';
import { anchors, useFx } from '../store/fx';
import { useGame } from '../store/game';

/** Turns game events into sound, haptics, flying XP, toasts and celebrations. */
function handleEvents() {
  const fx = useFx.getState();
  for (let e = useGame.getState().shiftEvent(); e; e = useGame.getState().shiftEvent()) {
    switch (e.type) {
      case 'xp': {
        const from = anchors.lastTap ?? { x: anchors.xpBar.x, y: anchors.xpBar.y + 200 };
        fx.pushPopup({ text: `+${e.amount}`, color: e.crit ? '#FFD452' : '#2EE59D', crit: e.crit, from });
        playSound(e.crit ? 'crit' : e.combo > 1 ? 'combo' : 'complete');
        haptic(e.crit ? 'heavy' : 'success');
        break;
      }
      case 'xpLost':
        playSound('uncheck');
        haptic('light');
        break;
      case 'questComplete':
        fx.pushToast({ icon: '🗺️', title: 'Daily quest complete!', subtitle: `+${e.bonusXp} bonus XP` });
        playSound('quest');
        break;
      case 'achievement': {
        const a = achievementByKey(e.key);
        if (a) fx.pushToast({ icon: a.icon, title: `Achievement: ${a.name}`, subtitle: a.description });
        playSound('achievement');
        break;
      }
      case 'levelUp':
        fx.pushCelebration({ kind: 'level', level: e.level });
        playSound('levelup');
        haptic('heavy');
        break;
      case 'rankUp':
        fx.pushCelebration({ kind: 'rank', rank: e.rank });
        break;
    }
  }
  anchors.lastTap = null;
}

export function AppEffects() {
  useEffect(() => {
    const onActive = () => {
      drainWidgetQueue();
      useGame.getState().refresh(); // rolls over daily quests at local midnight
      syncNow();
    };
    // Wait for persisted state to load before the first refresh.
    const unhydrate = useGame.persist.onFinishHydration(onActive);
    if (useGame.persist.hasHydrated()) onActive();

    let syncTimer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useGame.subscribe((s, prev) => {
      if (s.events.length) handleEvents();
      if (s.tasks !== prev.tasks || s.quests !== prev.quests) {
        updateWidgets();
        clearTimeout(syncTimer);
        syncTimer = setTimeout(syncNow, 800);
      }
      if (s.settings.leaderboardOptIn !== prev.settings.leaderboardOptIn) syncNow();
    });

    const appState = AppState.addEventListener('change', (st) => st === 'active' && onActive());
    const interval = setInterval(onActive, 60_000);
    const tray = listenTray();
    updateWidgets();

    const auth = supabase?.auth.onAuthStateChange((_evt, session) => {
      const user = session?.user ?? null;
      useGame.getState().setUser(user?.id ?? null, user?.user_metadata?.username ?? user?.email?.split('@')[0] ?? null);
      subscribeRealtime(user?.id ?? null);
      if (user) syncNow();
    });

    const { reminders, reminderTimes } = useGame.getState().settings;
    if (Platform.OS !== 'web') applyReminders(reminders, reminderTimes).catch(() => {});

    return () => {
      unhydrate();
      unsub();
      appState.remove();
      clearInterval(interval);
      tray.then((off) => off());
      auth?.data.subscription.unsubscribe();
    };
  }, []);
  return null;
}
