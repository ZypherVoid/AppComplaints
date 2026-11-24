import { DIFFICULTIES, DIFFICULTY_XP, type Difficulty } from '@questlog/core';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, difficultyColor, fonts } from '../theme';

export function DifficultyPicker({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  return (
    <View style={styles.row}>
      {DIFFICULTIES.map((d) => {
        const on = d === value;
        const c = difficultyColor[d];
        return (
          <Pressable key={d} onPress={() => onChange(d)} style={[styles.chip, { borderColor: c }, on && { backgroundColor: c }]}>
            <Text style={[styles.name, { color: on ? colors.bg : c }]}>{d.toUpperCase()}</Text>
            <Text style={[styles.xp, { color: on ? colors.bg : colors.muted }]}>{DIFFICULTY_XP[d]} XP</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 2, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', minWidth: 76 },
  name: { fontFamily: fonts.display, fontSize: 14 },
  xp: { fontSize: 11, fontWeight: '800' },
});
