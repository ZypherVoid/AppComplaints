import { addDays, computeStats, DIFFICULTIES, localDateKey } from '@questlog/core';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarChart } from '../../components/BarChart';
import { useGame, useProfile } from '../../store/game';
import { colors, difficultyColor, fonts } from '../../theme';

export default function StatsScreen() {
  const tasks = useGame((s) => s.tasks);
  const quests = useGame((s) => s.quests);
  const profile = useProfile();
  const today = localDateKey(new Date());
  const stats = useMemo(() => computeStats(tasks, quests, today), [tasks, quests, today]);
  const accent = profile.rank.color;

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const xpData = days.map((d) => ({ label: d.slice(8), value: stats.xpPerDay[d] ?? 0 }));
  const diffData = DIFFICULTIES.map((d) => ({ label: d.slice(0, 4), value: stats.byDifficulty[d], color: difficultyColor[d] }));

  const tiles: [string, string | number][] = [
    ['Total XP', stats.totalXp],
    ['Tasks done', stats.totalTasks],
    ['Current streak', `🔥 ${stats.currentStreak}`],
    ['Longest streak', `${stats.longestStreak} day${stats.longestStreak === 1 ? '' : 's'}`],
    ['Critical hits', stats.crits],
    ['Best combo', `x${(1 + (Math.max(stats.maxCombo, 1) - 1) * 0.1).toFixed(1)}`],
    ['Quests done', stats.questsCompleted],
    ['Rank', `${profile.rank.badge} ${profile.rank.name}`],
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>STATS</Text>
        <View style={styles.tiles}>
          {tiles.map(([k, v]) => (
            <View key={k} style={styles.tile}>
              <Text style={[styles.tileValue, { color: accent }]}>{v}</Text>
              <Text style={styles.tileLabel}>{k}</Text>
            </View>
          ))}
        </View>
        <View style={styles.card}>
          <Text style={styles.section}>XP PER DAY · LAST 14 DAYS</Text>
          <BarChart data={xpData} color={accent} />
        </View>
        <View style={styles.card}>
          <Text style={styles.section}>TASKS BY DIFFICULTY</Text>
          <BarChart data={diffData} color={accent} height={110} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, maxWidth: 900, width: '100%', alignSelf: 'center' },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 32 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, width: 150, backgroundColor: colors.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border },
  tileValue: { fontFamily: fonts.display, fontSize: 24 },
  tileLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border },
  section: { color: colors.muted, fontFamily: fonts.display, fontSize: 14, letterSpacing: 1 },
});
