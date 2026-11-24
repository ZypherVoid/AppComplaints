import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Opt-in, max 2 friendly reminders a day. No guilt, no streak threats. */
const MESSAGES = [
  'Your quest log awaits — pick one small win? ⚔️',
  'A quick quest now could be a nice break. 🌟',
];

export async function applyReminders(enabled: boolean, times: string[]): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return true;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  for (const [i, time] of times.slice(0, 2).entries()) {
    const [hour, minute] = time.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: 'QuestLog', body: MESSAGES[i % MESSAGES.length] },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  }
  return true;
}
