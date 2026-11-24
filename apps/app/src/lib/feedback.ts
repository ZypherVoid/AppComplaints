import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useGame } from '../store/game';

const sources = {
  complete: require('../../assets/sounds/complete.wav'),
  uncheck: require('../../assets/sounds/uncheck.wav'),
  crit: require('../../assets/sounds/crit.wav'),
  combo: require('../../assets/sounds/combo.wav'),
  quest: require('../../assets/sounds/quest.wav'),
  achievement: require('../../assets/sounds/achievement.wav'),
  levelup: require('../../assets/sounds/levelup.wav'),
};
export type SoundName = keyof typeof sources;

const players: Partial<Record<SoundName, AudioPlayer>> = {};

export function playSound(name: SoundName) {
  if (!useGame.getState().settings.sound) return;
  try {
    const p = (players[name] ??= createAudioPlayer(sources[name]));
    p.seekTo(0);
    p.play();
  } catch {
    // audio can fail before first user interaction on web; ignore
  }
}

type HapticKind = 'light' | 'success' | 'heavy' | 'warning';

export function haptic(kind: HapticKind) {
  if (Platform.OS === 'web' || !useGame.getState().settings.haptics) return;
  if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  if (kind === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
}
