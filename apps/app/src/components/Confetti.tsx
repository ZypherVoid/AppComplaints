import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

const COLORS = ['#FFD452', '#FF4DDB', '#48DBFB', '#2EE59D', '#FF9F43', '#A29BFE'];

function Piece({ i, w, h }: { i: number; w: number; h: number }) {
  const cfg = useMemo(
    () => ({
      x: Math.random() * w,
      drift: (Math.random() - 0.5) * 200,
      spin: (Math.random() - 0.5) * 1440,
      delay: Math.random() * 400,
      dur: 1800 + Math.random() * 1400,
      size: 6 + Math.random() * 8,
      color: COLORS[i % COLORS.length],
    }),
    [],
  );
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(cfg.delay, withTiming(1, { duration: cfg.dur, easing: Easing.out(Easing.quad) }));
  }, []);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: cfg.x + cfg.drift * t.value },
      { translateY: -40 + (h + 80) * t.value },
      { rotate: `${cfg.spin * t.value}deg` },
    ],
    opacity: 1 - Math.max(0, t.value - 0.8) * 5,
  }));
  return <Animated.View style={[{ position: 'absolute', width: cfg.size, height: cfg.size * 1.6, backgroundColor: cfg.color, borderRadius: 2 }, style]} />;
}

export function Confetti({ count = 80 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => <Piece key={i} i={i} w={width} h={height} />)}
    </View>
  );
}
