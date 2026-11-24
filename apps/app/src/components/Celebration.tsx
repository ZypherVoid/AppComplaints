import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import { rankForLevel } from '@questlog/core';
import { useFx } from '../store/fx';
import { colors, fonts } from '../theme';
import { Burst } from './Burst';
import { Confetti } from './Confetti';

/** Full-screen level-up / rank-up celebration. Tap to continue. */
export function Celebration() {
  const current = useFx((s) => s.celebrations[0]);
  const next = useFx((s) => s.shiftCelebration);
  const spin = useSharedValue(0);

  useEffect(() => {
    spin.value = 0;
    spin.value = withRepeat(withTiming(1, { duration: 6000 }), -1);
  }, [current]);
  const glow = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 360}deg` }] }));

  if (!current) return null;
  const rank = current.kind === 'rank' ? current.rank : rankForLevel(current.level);
  const isRank = current.kind === 'rank';

  return (
    <Modal transparent animationType="fade" visible onRequestClose={next}>
      <Pressable style={styles.backdrop} onPress={next}>
        <Confetti count={isRank ? 140 : 80} />
        <Animated.Text entering={ZoomIn.springify().damping(8)} style={[styles.headline, { color: rank.color, textShadowColor: rank.color }]}>
          {isRank ? 'RANK UP!' : 'LEVEL UP!'}
        </Animated.Text>
        <View style={styles.badgeWrap}>
          <Burst size={300} />
          <Animated.View style={[styles.rays, { borderColor: rank.glow }, glow]} />
          <Animated.View entering={ZoomIn.delay(250).springify().damping(6)} style={[styles.badge, { borderColor: rank.color, shadowColor: rank.color }]}>
            {isRank ? <Text style={styles.badgeEmoji}>{rank.badge}</Text> : <Text style={[styles.badgeLevel, { color: rank.color }]}>{current.level}</Text>}
          </Animated.View>
        </View>
        <Animated.Text entering={FadeIn.delay(600)} style={styles.sub}>
          {isRank ? `You are now ${rank.name}. New colors unlocked!` : `You reached level ${current.level}. Keep questing!`}
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(1200)} style={styles.tap}>Tap to continue</Animated.Text>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(5,5,12,0.94)', alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 },
  headline: { fontFamily: fonts.display, fontSize: 56, textShadowRadius: 24, textShadowOffset: { width: 0, height: 0 } },
  badgeWrap: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 220, height: 220, borderRadius: 40, borderWidth: 4, borderStyle: 'dashed', opacity: 0.7 },
  badge: {
    width: 160, height: 160, borderRadius: 80, borderWidth: 6, backgroundColor: colors.card,
    alignItems: 'center', justifyContent: 'center', shadowOpacity: 1, shadowRadius: 30,
  },
  badgeEmoji: { fontSize: 80 },
  badgeLevel: { fontFamily: fonts.display, fontSize: 80 },
  sub: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  tap: { color: colors.muted, fontSize: 14 },
});
