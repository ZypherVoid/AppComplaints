import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function BarChart({ data, color, height = 140 }: { data: { label: string; value: number; color?: string }[]; color: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={[styles.wrap, { height: height + 34 }]}>
      {data.map((d, i) => (
        <View key={i} style={styles.col}>
          <Text style={styles.value}>{d.value || ''}</Text>
          <View style={[styles.bar, { height: Math.max(2, (d.value / max) * height), backgroundColor: d.color ?? color }]} />
          <Text style={styles.label} numberOfLines={1}>{d.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '80%', borderRadius: 4 },
  value: { color: colors.muted, fontSize: 9, fontWeight: '700', marginBottom: 2 },
  label: { color: colors.muted, fontSize: 9, marginTop: 4 },
});
