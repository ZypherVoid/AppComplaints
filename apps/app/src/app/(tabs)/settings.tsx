import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { applyReminders } from '../../lib/reminders';
import { supabase } from '../../lib/supabase';
import { syncNow } from '../../lib/sync';
import { useGame, useProfile } from '../../store/game';
import { colors, fonts } from '../../theme';

function Row({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const accent = useProfile().rank.color;
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: accent, false: colors.border }} />
    </View>
  );
}

function Account() {
  const userId = useGame((s) => s.userId);
  const username = useGame((s) => s.username);
  const pending = useGame((s) => s.outbox.tasks.length);
  const accent = useProfile().rank.color;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  if (!supabase) return <Text style={styles.rowSub}>Cloud sync is off (no Supabase config). Your data is saved on this device.</Text>;

  if (userId)
    return (
      <View style={{ gap: 8 }}>
        <Text style={styles.rowLabel}>Signed in as {username}</Text>
        <Text style={styles.rowSub}>{pending ? `${pending} change(s) waiting to sync` : 'All synced ✓'}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable style={[styles.btn, { borderColor: accent }]} onPress={() => syncNow()}><Text style={styles.btnText}>Sync now</Text></Pressable>
          <Pressable style={styles.btn} onPress={() => supabase!.auth.signOut()}><Text style={styles.btnText}>Sign out</Text></Pressable>
        </View>
      </View>
    );

  const auth = async (mode: 'in' | 'up') => {
    setMsg('');
    const { error } =
      mode === 'in'
        ? await supabase!.auth.signInWithPassword({ email, password })
        : await supabase!.auth.signUp({ email, password, options: { data: { username: email.split('@')[0] } } });
    setMsg(error ? error.message : mode === 'up' ? 'Check your email to confirm, then sign in.' : '');
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.rowSub}>Sign in to sync across web, desktop, phone and widgets.</Text>
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.muted} secureTextEntry value={password} onChangeText={setPassword} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable style={[styles.btn, { backgroundColor: accent, borderColor: accent }]} onPress={() => auth('in')}><Text style={[styles.btnText, { color: colors.bg }]}>Sign in</Text></Pressable>
        <Pressable style={styles.btn} onPress={() => auth('up')}><Text style={styles.btnText}>Create account</Text></Pressable>
      </View>
      {!!msg && <Text style={styles.rowSub}>{msg}</Text>}
    </View>
  );
}

export default function SettingsScreen() {
  const settings = useGame((s) => s.settings);
  const userId = useGame((s) => s.userId);
  const setSettings = useGame((s) => s.setSettings);
  const [timesText, setTimesText] = useState(settings.reminderTimes.join(', '));
  const [reminderMsg, setReminderMsg] = useState('');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    applyReminders(settings.reminders, settings.reminderTimes).then((ok) => setReminderMsg(ok ? '' : 'Notifications permission was denied.'));
  }, [settings.reminders, settings.reminderTimes.join()]);

  const saveTimes = () => {
    const times = timesText.split(',').map((s) => s.trim()).filter((s) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s)).slice(0, 2);
    setSettings({ reminderTimes: times.length ? times : ['09:00'] });
    setTimesText((times.length ? times : ['09:00']).join(', '));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>SETTINGS</Text>

        <Text style={styles.section}>ACCOUNT</Text>
        <View style={styles.card}><Account /></View>

        <Text style={styles.section}>FEEDBACK</Text>
        <View style={styles.card}>
          <Row label="Sound effects" value={settings.sound} onChange={(v) => setSettings({ sound: v })} />
          {Platform.OS !== 'web' && <Row label="Haptics" value={settings.haptics} onChange={(v) => setSettings({ haptics: v })} />}
        </View>

        {Platform.OS !== 'web' && (
          <>
            <Text style={styles.section}>REMINDERS</Text>
            <View style={styles.card}>
              <Row label="Daily reminders" sub="Off by default. Max 2 a day, always friendly." value={settings.reminders} onChange={(v) => setSettings({ reminders: v })} />
              {settings.reminders && (
                <TextInput style={styles.input} value={timesText} onChangeText={setTimesText} onBlur={saveTimes} placeholder="09:00, 18:30" placeholderTextColor={colors.muted} />
              )}
              {!!reminderMsg && <Text style={styles.rowSub}>{reminderMsg}</Text>}
            </View>
          </>
        )}

        <Text style={styles.section}>SOCIAL</Text>
        <View style={styles.card}>
          <Row label="Friends leaderboard" sub="Opt-in. Friends see only your username and weekly XP." value={settings.leaderboardOptIn} onChange={(v) => setSettings({ leaderboardOptIn: v })} />
          {settings.leaderboardOptIn && userId && (
            <Pressable style={styles.btn} onPress={() => router.push('/leaderboard')}><Text style={styles.btnText}>Open leaderboard</Text></Pressable>
          )}
        </View>

        <Text style={styles.foot}>QuestLog has no paid boosts, no ads and no guilt trips. Rest days are part of the journey. 💜</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 32 },
  section: { color: colors.muted, fontFamily: fonts.display, fontSize: 14, letterSpacing: 1, marginTop: 8 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { color: colors.text, fontSize: 16, fontWeight: '700' },
  rowSub: { color: colors.muted, fontSize: 13 },
  input: { backgroundColor: colors.cardHi, color: colors.text, borderRadius: 12, padding: 12, fontSize: 15, borderWidth: 1, borderColor: colors.border },
  btn: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' },
  btnText: { color: colors.text, fontWeight: '800' },
  foot: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 20 },
});
