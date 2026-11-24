import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeOut, SlideInDown, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { anchors, useFx, type Popup, type Toast } from '../store/fx';
import { colors, fonts } from '../theme';

/** "+25" pops at the checkbox, then flies into the XP bar. */
function FlyingXp({ p }: { p: Popup }) {
  const remove = useFx((s) => s.removePopup);
  const t = useSharedValue(0);
  const scale = useSharedValue(0.3);
  const to = anchors.xpBar;

  useEffect(() => {
    scale.value = withSequence(withSpring(p.crit ? 2 : 1.4, { damping: 5 }), withDelay(250, withTiming(0.6, { duration: 450 })));
    t.value = withDelay(350, withTiming(1, { duration: 550, easing: Easing.in(Easing.cubic) }, (ok) => ok && runOnJS(remove)(p.id)));
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - Math.max(0, t.value - 0.85) / 0.15,
    transform: [
      { translateX: p.from.x + (to.x - p.from.x) * t.value - 40 },
      // arc upward on the way to the bar
      { translateY: p.from.y + (to.y - p.from.y) * t.value - 60 * Math.sin(Math.PI * t.value) - 20 },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View style={[styles.popup, style]} pointerEvents="none">
      <Text style={[styles.popupText, { color: p.color, textShadowColor: p.color }]}>{p.text}</Text>
      {p.crit && <Text style={styles.critLabel}>CRITICAL!</Text>}
    </Animated.View>
  );
}

function ToastView({ t }: { t: Toast }) {
  const remove = useFx((s) => s.removeToast);
  useEffect(() => {
    const id = setTimeout(() => remove(t.id), 2800);
    return () => clearTimeout(id);
  }, []);
  return (
    <Animated.View entering={SlideInDown.springify()} exiting={FadeOut} style={styles.toast}>
      <Text style={styles.toastIcon}>{t.icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.toastTitle}>{t.title}</Text>
        {t.subtitle && <Text style={styles.toastSub}>{t.subtitle}</Text>}
      </View>
    </Animated.View>
  );
}

export function FxLayer() {
  const popups = useFx((s) => s.popups);
  const toasts = useFx((s) => s.toasts);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {popups.map((p) => <FlyingXp key={p.id} p={p} />)}
      <View style={styles.toasts} pointerEvents="none">
        {toasts.slice(-3).map((t) => <ToastView key={t.id} t={t} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  popup: { position: 'absolute', left: 0, top: 0, width: 80, alignItems: 'center' },
  popupText: { fontFamily: fonts.display, fontSize: 30, textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
  critLabel: { color: colors.gold, fontFamily: fonts.display, fontSize: 12 },
  toasts: { position: 'absolute', bottom: 96, left: 16, right: 16, gap: 8, maxWidth: 520, alignSelf: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16,
    backgroundColor: colors.cardHi, borderWidth: 2, borderColor: colors.gold,
  },
  toastIcon: { fontSize: 30 },
  toastTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 18 },
  toastSub: { color: colors.muted, fontSize: 13, fontWeight: '600' },
});
