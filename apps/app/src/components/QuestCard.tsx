import { questLabel, type DailyQuest } from '@questlog/core';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

export function QuestCard({ quests, accent }: { quests: DailyQuest[]; accent: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>⚔️ DAILY QUESTS</Text>
      {quests.map((q) => (
        <View key={q.id} style={styles.quest}>
          <View style={styles.row}>
            <Text style={[styles.label, q.completed && styles.done]}>{q.completed ? '✅ ' : ''}{questLabel(q)}</Text>
            <Text style={[styles.bonus, { color: accent }]}>+{q.bonusXp}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(q.progress / q.target) * 100}%`, backgroundColor: q.completed ? colors.good : accent }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.border },
  heading: { color: colors.text, fontFamily: fonts.display, fontSize: 16, letterSpacing: 1 },
  quest: { gap: 5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 },
  done: { color: colors.muted },
  bonus: { fontFamily: fonts.display, fontSize: 14 },
  track: { height: 6, backgroundColor: colors.cardHi, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
});
