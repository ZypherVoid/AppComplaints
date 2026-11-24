import { useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { anchors } from '../store/fx';
import { useProfile } from '../store/game';
import { colors, fonts } from '../theme';

export function XpBar() {
  const p = useProfile();
  const accent = p.rank.color;
  const ref = useRef<ComponentRef<typeof View>>(null);
  const progress = useSharedValue(p.level.progress);
  const pulse = useSharedValue(1);

  useEffect(() => {
    progress.value = withSpring(p.level.progress, { damping: 14 });
    pulse.value = withSequence(withTiming(1.06, { duration: 120 }), withSpring(1));
  }, [p.xp]);

  const fill = useAnimatedStyle(() => ({ width: `${Math.max(progress.value * 100, 2)}%` }));
  const bump = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const measure = () =>
    ref.current?.measureInWindow((x, y, w, h) => {
      anchors.xpBar = { x: x + w / 2, y: y + h / 2 };
    });

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={[styles.level, { color: accent, textShadowColor: accent }]}>LV {p.level.level}</Text>
        <View style={[styles.rank, { borderColor: accent }]}>
          <Text style={styles.rankText}>{p.rank.badge} {p.rank.name.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={styles.streak}>🔥 {p.streak.current}</Text>
        {p.streak.freezesLeft > 0 && <Text style={styles.freeze}>🧊</Text>}
      </View>
      <Animated.View ref={ref} onLayout={measure} style={[styles.track, bump]}>
        <Animated.View style={[styles.fill, { backgroundColor: accent, shadowColor: accent }, fill]} />
      </Animated.View>
      <Text style={styles.xp}>
        {p.level.xpIntoLevel} / {p.level.xpForNext} XP · {p.xp} total
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  level: { fontFamily: fonts.display, fontSize: 34, textShadowRadius: 12, textShadowOffset: { width: 0, height: 0 } },
  rank: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  rankText: { color: colors.text, fontFamily: fonts.display, fontSize: 13, letterSpacing: 1 },
  streak: { color: colors.text, fontFamily: fonts.display, fontSize: 22 },
  freeze: { fontSize: 18 },
  track: { height: 16, backgroundColor: colors.cardHi, borderRadius: 999, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  fill: { height: '100%', borderRadius: 999, shadowOpacity: 1, shadowRadius: 10 },
  xp: { color: colors.muted, fontSize: 12, fontWeight: '700' },
});
