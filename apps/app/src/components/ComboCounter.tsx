import { comboMultiplier, COMBO_WINDOW_MS } from '@questlog/core';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { ZoomIn, ZoomOut, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useGame } from '../store/game';
import { colors, fonts } from '../theme';

/** Floating "COMBO x1.3" counter, visible while the 30 min combo window is open. */
export function ComboCounter() {
  const tasks = useGame((s) => s.tasks);
  const [now, setNow] = useState(Date.now());
  const pop = useSharedValue(1);

  const last = tasks.reduce<{ at: string; combo: number } | null>(
    (m, t) => (t.completedAt && !t.deleted && (!m || t.completedAt > m.at) ? { at: t.completedAt, combo: t.combo ?? 1 } : m),
    null,
  );
  const remaining = last ? COMBO_WINDOW_MS - (now - new Date(last.at).getTime()) : 0;
  const active = !!last && last.combo >= 2 && remaining > 0;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    pop.value = withSequence(withTiming(1.35, { duration: 100 }), withSpring(1, { damping: 5 }));
  }, [last?.combo]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  if (!active) return null;
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  return (
    <Animated.View entering={ZoomIn} exiting={ZoomOut} style={[styles.wrap, style]} pointerEvents="none">
      <Text style={styles.label}>COMBO</Text>
      <Text style={styles.mult}>x{comboMultiplier(last!.combo).toFixed(1)}</Text>
      <Text style={styles.timer}>{mins}:{String(secs).padStart(2, '0')}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute', right: 16, bottom: 110, alignItems: 'center', padding: 10, borderRadius: 16,
    backgroundColor: colors.cardHi, borderWidth: 2, borderColor: '#FF4DDB', shadowColor: '#FF4DDB', shadowOpacity: 0.9, shadowRadius: 14,
  },
  label: { color: '#FF4DDB', fontFamily: fonts.display, fontSize: 12, letterSpacing: 2 },
  mult: { color: colors.text, fontFamily: fonts.display, fontSize: 30 },
  timer: { color: colors.muted, fontSize: 11, fontWeight: '700' },
});
