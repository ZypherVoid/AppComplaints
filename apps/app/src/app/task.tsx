import { addDays, localDateKey, type Difficulty } from '@questlog/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DifficultyPicker } from '../components/DifficultyPicker';
import { estimateDifficulty } from '../lib/ai';
import { useGame, useProfile } from '../store/game';
import { colors, fonts } from '../theme';

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useGame((s) => s.tasks.find((t) => t.id === id));
  const { addTask, updateTask, deleteTask } = useGame.getState();
  const accent = useProfile().rank.color;
  const today = localDateKey(new Date());

  const [title, setTitle] = useState(existing?.title ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'easy');
  const [dueDate, setDueDate] = useState<string>(existing?.dueDate ?? '');
  const [estimating, setEstimating] = useState(false);
  const [aiNote, setAiNote] = useState('');

  const validDate = dueDate === '' || /^\d{4}-\d{2}-\d{2}$/.test(dueDate);
  const canSave = title.trim().length > 0 && validDate;
  const locked = !!existing?.completedAt; // XP already awarded; don't allow changing difficulty

  const save = () => {
    if (!canSave) return;
    const data = { title: title.trim(), notes: notes.trim() || null, difficulty, dueDate: dueDate || null };
    if (existing) updateTask(existing.id, locked ? { ...data, difficulty: existing.difficulty } : data);
    else addTask({ ...data, notes: data.notes ?? undefined });
    router.back();
  };

  const estimate = async () => {
    if (!title.trim()) return;
    setEstimating(true);
    const r = await estimateDifficulty(title.trim());
    setDifficulty(r.difficulty);
    setAiNote(r.source === 'ai' ? `AI suggests ${r.difficulty.toUpperCase()} — change it if you disagree.` : `Offline guess: ${r.difficulty.toUpperCase()}. AI unavailable: ${r.reason}`);
    setEstimating(false);
  };

  const dueChips: [string, string][] = [
    ['Today', today],
    ['Tomorrow', addDays(today, 1)],
    ['Next week', addDays(today, 7)],
    ['No date', ''],
  ];

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>QUEST</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Finish the quarterly report"
        placeholderTextColor={colors.muted}
        autoFocus={!existing}
        onSubmitEditing={save}
      />

      <Text style={styles.label}>NOTES</Text>
      <TextInput style={[styles.input, { minHeight: 80 }]} value={notes} onChangeText={setNotes} multiline placeholder="Optional" placeholderTextColor={colors.muted} />

      <Text style={styles.label}>DUE</Text>
      <View style={styles.chips}>
        {dueChips.map(([label, value]) => (
          <Pressable key={label} onPress={() => setDueDate(value)} style={[styles.chip, dueDate === value && { borderColor: accent, backgroundColor: colors.cardHi }]}>
            <Text style={styles.chipText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={[styles.input, !validDate && { borderColor: colors.danger }]} value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} />

      <View style={styles.diffHeader}>
        <Text style={styles.label}>DIFFICULTY</Text>
        {!locked && (
          <Pressable onPress={estimate} style={[styles.ai, { borderColor: accent }]} disabled={estimating}>
            {estimating ? <ActivityIndicator color={accent} /> : <Text style={[styles.aiText, { color: accent }]}>✨ AI estimate</Text>}
          </Pressable>
        )}
      </View>
      {locked ? (
        <Text style={styles.note}>Difficulty is locked once a quest is completed.</Text>
      ) : (
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />
      )}
      {!!aiNote && <Text style={styles.note}>{aiNote}</Text>}

      <Pressable onPress={save} disabled={!canSave} style={[styles.save, { backgroundColor: accent, opacity: canSave ? 1 : 0.4 }]}>
        <Text style={styles.saveText}>{existing ? 'SAVE QUEST' : 'ACCEPT QUEST'}</Text>
      </Pressable>
      {existing && (
        <Pressable onPress={() => { deleteTask(existing.id); router.back(); }} style={styles.delete}>
          <Text style={styles.deleteText}>Delete quest{existing.completedAt ? ' (removes its XP)' : ''}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' },
  label: { color: colors.muted, fontFamily: fonts.display, fontSize: 13, letterSpacing: 1, marginTop: 8 },
  input: {
    backgroundColor: colors.card, color: colors.text, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border,
    padding: 14, fontSize: 16, fontWeight: '600',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { color: colors.text, fontWeight: '700' },
  diffHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  ai: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, minWidth: 120, alignItems: 'center' },
  aiText: { fontWeight: '800' },
  note: { color: colors.muted, fontSize: 13 },
  save: { marginTop: 18, borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  saveText: { color: colors.bg, fontFamily: fonts.display, fontSize: 20, letterSpacing: 1 },
  delete: { alignItems: 'center', padding: 14 },
  deleteText: { color: colors.danger, fontWeight: '700' },
});
