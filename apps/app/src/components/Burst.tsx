import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

/** Web fallback for the Lottie burst: expanding neon rings with Reanimated. */
function Ring({ delay, color, size }: { delay: number; color: string; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1400 }), -1));
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: 1 - t.value, transform: [{ scale: t.value }] }));
  return (
    <Animated.View
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 6, borderColor: color }, style]}
    />
  );
}

export function Burst({ size }: { size: number }) {
  return (
    <View style={{ position: 'absolute', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {['#FFD452', '#FF4DDB', '#48DBFB'].map((c, i) => <Ring key={c} delay={i * 200} color={c} size={size * 0.9} />)}
    </View>
  );
}
