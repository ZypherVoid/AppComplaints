import { localDateKey } from '@questlog/core';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ComboCounter } from '../../components/ComboCounter';
import { QuestCard } from '../../components/QuestCard';
import { TaskRow } from '../../components/TaskRow';
import { XpBar } from '../../components/XpBar';
import { useGame, useProfile, visibleTasks } from '../../store/game';
import { colors, fonts } from '../../theme';

export default function QuestsScreen() {
  const allTasks = useGame((s) => s.tasks);
  const quests = useGame((s) => s.quests);
  const profile = useProfile();
  const [showDone, setShowDone] = useState(false);
  const today = localDateKey(new Date());
  const accent = profile.rank.color;

  const { open, doneToday, olderDone } = useMemo(() => {
    const tasks = visibleTasks(allTasks);
    const open = tasks
      .filter((t) => !t.completedAt)
      .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || a.createdAt.localeCompare(b.createdAt));
    const done = tasks.filter((t) => t.completedAt).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
    return {
      open,
      doneToday: done.filter((t) => localDateKey(new Date(t.completedAt!)) === today),
      olderDone: done.filter((t) => localDateKey(new Date(t.completedAt!)) !== today),
    };
  }, [allTasks, today]);

  const todaysQuests = quests.filter((q) => q.date === today);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <XpBar />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {profile.streak.lostStreak > 0 && (
          <View style={[styles.card, { borderColor: accent }]}>
            <Text style={styles.cardTitle}>🌱 Fresh start</Text>
            <Text style={styles.cardText}>
              Your {profile.streak.lostStreak}-day streak was awesome. Rest days happen to every hero — finish one task today to light a new flame.
            </Text>
          </View>
        )}
        {!profile.streak.doneToday && profile.streak.current > 0 && (
          <Text style={styles.hint}>Complete any task today to keep your 🔥 {profile.streak.current}-day streak (+{Math.min(profile.streak.current * 5 + 5, 50)}% XP).</Text>
        )}

        {todaysQuests.length > 0 && <QuestCard quests={todaysQuests} accent={accent} />}

        <Text style={styles.section}>TO DO · {open.length}</Text>
        {open.length === 0 && (
          <Text style={styles.empty}>No open quests. Tap ＋ to add one!</Text>
        )}
        {open.map((t) => <TaskRow key={t.id} task={t} today={today} />)}

        {doneToday.length > 0 && <Text style={styles.section}>DONE TODAY · {doneToday.length}</Text>}
        {doneToday.map((t) => <TaskRow key={t.id} task={t} today={today} />)}

        {olderDone.length > 0 && (
          <Pressable onPress={() => setShowDone(!showDone)}>
            <Text style={styles.section}>{showDone ? '▾' : '▸'} COMPLETED EARLIER · {olderDone.length}</Text>
          </Pressable>
        )}
        {showDone && olderDone.slice(0, 50).map((t) => <TaskRow key={t.id} task={t} today={today} />)}
        <View style={{ height: 120 }} />
      </ScrollView>

      <ComboCounter />
      <Pressable
        style={[styles.fab, { backgroundColor: accent, shadowColor: accent }]}
        onPress={() => router.push('/task')}
        accessibilityLabel="Add task"
      >
        <Text style={styles.fabText}>＋</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  content: { padding: 16, gap: 10, maxWidth: 760, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 14, borderWidth: 2, gap: 4 },
  cardTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 18 },
  cardText: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  hint: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  section: { color: colors.muted, fontFamily: fonts.display, fontSize: 14, letterSpacing: 1, marginTop: 10 },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center', paddingVertical: 24 },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 64, height: 64, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.9, shadowRadius: 16, elevation: 8,
  },
  fabText: { color: colors.bg, fontSize: 36, fontWeight: '900', marginTop: -2 },
});
