import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { useGame, useProfile } from '../store/game';
import { colors, fonts } from '../theme';

interface Entry { username: string; weekly_xp: number; level: number; is_me: boolean }

export default function Leaderboard() {
  const userId = useGame((s) => s.userId);
  const accent = useProfile().rank.color;
  const [rows, setRows] = useState<Entry[]>([]);
  const [friend, setFriend] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('weekly_leaderboard');
    if (error) setMsg(error.message);
    else setRows(data ?? []);
  };
  useEffect(() => { load(); }, [userId]);

  const add = async () => {
    if (!supabase || !friend.trim()) return;
    const { error } = await supabase.rpc('add_friend', { friend_username: friend.trim() });
    setMsg(error ? error.message : `Added ${friend.trim()}!`);
    setFriend('');
    load();
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <View style={styles.addRow}>
        <TextInput style={styles.input} value={friend} onChangeText={setFriend} placeholder="Friend's username" placeholderTextColor={colors.muted} autoCapitalize="none" />
        <Pressable style={[styles.btn, { backgroundColor: accent }]} onPress={add}><Text style={styles.btnText}>Add</Text></Pressable>
      </View>
      {!!msg && <Text style={styles.msg}>{msg}</Text>}
      {rows.map((r, i) => (
        <View key={r.username} style={[styles.row, r.is_me && { borderColor: accent }]}>
          <Text style={[styles.pos, { color: i < 3 ? accent : colors.muted }]}>{['🥇', '🥈', '🥉'][i] ?? `#${i + 1}`}</Text>
          <Text style={styles.name}>{r.username}{r.is_me ? ' (you)' : ''}</Text>
          <Text style={styles.lvl}>Lv {r.level}</Text>
          <Text style={[styles.xp, { color: accent }]}>{r.weekly_xp} XP</Text>
        </View>
      ))}
      {rows.length === 0 && <Text style={styles.msg}>Add friends who have also opted in to see them here.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' },
  addRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: colors.card, color: colors.text, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.border },
  btn: { borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  btnText: { color: colors.bg, fontFamily: fonts.display, fontSize: 16 },
  msg: { color: colors.muted, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border },
  pos: { fontFamily: fonts.display, fontSize: 20, width: 36 },
  name: { color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 },
  lvl: { color: colors.muted, fontWeight: '700' },
  xp: { fontFamily: fonts.display, fontSize: 18 },
});
