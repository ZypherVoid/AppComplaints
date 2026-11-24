import type { Task } from '@questlog/core';
import { router } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { anchors } from '../store/fx';
import { useGame } from '../store/game';
import { colors, difficultyColor, fonts } from '../theme';

export function TaskRow({ task, today }: { task: Task; today: string }) {
  const toggle = useGame((s) => s.toggleTask);
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const scale = useSharedValue(1);
  const done = !!task.completedAt;
  const color = difficultyColor[task.difficulty];
  const overdue = !done && task.dueDate && task.dueDate < today;

  const onCheck = () => {
    scale.value = withSequence(withTiming(0.8, { duration: 80 }), withSpring(1, { damping: 6 }));
    boxRef.current?.measureInWindow((x, y, w, h) => {
      anchors.lastTap = { x: x + w / 2, y: y + h / 2 };
      toggle(task.id);
    });
  };
  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeIn} layout={LinearTransition} style={[styles.row, done && styles.rowDone]}>
      <Pressable onPress={onCheck} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: done }} aria-checked={done} accessibilityLabel={`Complete ${task.title}`}>
        <Animated.View ref={boxRef} style={[styles.box, { borderColor: color }, done && { backgroundColor: color }, boxStyle]}>
          {done && <Text style={styles.tick}>✓</Text>}
        </Animated.View>
      </Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}>
        <Text style={[styles.title, done && styles.titleDone]} numberOfLines={2}>{task.title}</Text>
        <View style={styles.meta}>
          <Text style={[styles.pill, { color, borderColor: color }]}>{task.difficulty.toUpperCase()}</Text>
          {task.dueDate && <Text style={[styles.due, overdue && { color: colors.danger }]}>📅 {task.dueDate === today ? 'Today' : task.dueDate}</Text>}
          {task.crit && <Text style={styles.crit}>CRIT!</Text>}
        </View>
      </Pressable>
      <Text style={[styles.xp, { color }]}>+{done ? task.xpAwarded : task.xpValue}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  rowDone: { opacity: 0.55 },
  box: { width: 40, height: 40, borderRadius: 12, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  tick: { color: colors.bg, fontSize: 24, fontWeight: '900' },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  titleDone: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', gap: 8, marginTop: 6, alignItems: 'center' },
  pill: { fontSize: 10, fontWeight: '900', borderWidth: 1.5, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1, letterSpacing: 1 },
  due: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  crit: { color: colors.gold, fontSize: 11, fontWeight: '900' },
  xp: { fontFamily: fonts.display, fontSize: 20 },
});
