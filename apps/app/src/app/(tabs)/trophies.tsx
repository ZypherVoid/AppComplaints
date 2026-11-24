import { ACHIEVEMENTS, RANKS } from '@questlog/core';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGame, useProfile } from '../../store/game';
import { colors, fonts } from '../../theme';

export default function TrophyRoom() {
  const unlocked = useGame((s) => s.achievements);
  const profile = useProfile();
  const have = new Map(unlocked.map((a) => [a.key, a]));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>TROPHY ROOM</Text>

        <Text style={styles.section}>RANKS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {RANKS.map((r) => {
            const earned = profile.level.level >= r.minLevel;
            return (
              <View key={r.key} style={[styles.rank, { borderColor: earned ? r.color : colors.border, opacity: earned ? 1 : 0.4 }]}>
                <Text style={styles.rankBadge}>{earned ? r.badge : '🔒'}</Text>
                <Text style={[styles.rankName, { color: earned ? r.color : colors.muted }]}>{r.name}</Text>
                <Text style={styles.rankLvl}>Lv {r.minLevel}+</Text>
              </View>
            );
          })}
        </ScrollView>

        <Text style={styles.section}>ACHIEVEMENTS · {have.size}/{ACHIEVEMENTS.length}</Text>
        <View style={styles.grid}>
          {ACHIEVEMENTS.map((a) => {
            const u = have.get(a.key);
            return (
              <View key={a.key} style={[styles.ach, u && { borderColor: profile.rank.color }]}>
                <Text style={[styles.achIcon, !u && { opacity: 0.25 }]}>{u ? a.icon : '🔒'}</Text>
                <Text style={[styles.achName, !u && { color: colors.muted }]} numberOfLines={1}>{a.name}</Text>
                <Text style={styles.achDesc} numberOfLines={2}>{a.description}</Text>
                {u && <Text style={styles.achDate}>{u.unlockedAt.slice(0, 10)}</Text>}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, maxWidth: 900, width: '100%', alignSelf: 'center' },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 32 },
  section: { color: colors.muted, fontFamily: fonts.display, fontSize: 14, letterSpacing: 1, marginTop: 8 },
  rank: { width: 96, alignItems: 'center', padding: 12, borderRadius: 18, borderWidth: 2, backgroundColor: colors.card },
  rankBadge: { fontSize: 36 },
  rankName: { fontFamily: fonts.display, fontSize: 15 },
  rankLvl: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  ach: {
    width: 150, flexGrow: 1, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: colors.border,
    backgroundColor: colors.card, alignItems: 'center', gap: 2,
  },
  achIcon: { fontSize: 36 },
  achName: { color: colors.text, fontFamily: fonts.display, fontSize: 15 },
  achDesc: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  achDate: { color: colors.muted, fontSize: 10, marginTop: 2 },
});
