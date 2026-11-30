import { Pressable, StyleSheet, Text, View } from 'react-native';
import { toBits } from '@network-planner/subnet-core';
import { MONO, useTheme } from '../theme';

const PLACE_VALUES = [128, 64, 32, 16, 8, 4, 2, 1];

/**
 * One row per byte, one tappable cell per bit. Tapping a cell calls
 * onToggle(index), where index counts from the most significant bit.
 * Each row ends with that byte's decimal and hex value.
 */
export function BitGrid({ value, width, onToggle, dimmed }) {
  const t = useTheme();
  const bits = toBits(value, width);
  const rows = [];
  for (let start = 0; start < width; start += 8) rows.push(bits.slice(start, start + 8));

  return (
    <View style={dimmed && styles.dimmed}>
      <View style={styles.row}>
        {PLACE_VALUES.map(p => (
          <Text key={p} style={[styles.place, MONO, { color: t.textMuted }]}>{p}</Text>
        ))}
        <View style={styles.byteLabel} />
      </View>
      {rows.map((row, r) => {
        const byte = row.reduce((sum, b) => sum + b.bit * b.placeValue, 0);
        return (
          <View key={r} style={styles.row}>
            {row.map(b => {
              const on = b.bit === 1;
              return (
                <Pressable
                  key={b.index}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Bit ${width - b.index}, worth ${b.placeValue} in byte ${r + 1}`}
                  onPress={() => onToggle(b.index)}
                  hitSlop={2}
                  style={({ pressed }) => [
                    styles.cell,
                    {
                      backgroundColor: on ? t.primary : t.surfaceMuted,
                      borderColor: on ? t.primary : t.border,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.bit, MONO, { color: on ? t.primaryText : t.textMuted }]}>{b.bit}</Text>
                </Pressable>
              );
            })}
            <View style={styles.byteLabel}>
              <Text style={[styles.byteDec, MONO, { color: t.text }]}>{byte}</Text>
              <Text style={[styles.byteHex, MONO, { color: t.textMuted }]}>
                {byte.toString(16).toUpperCase().padStart(2, '0')}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.45 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  place: { flex: 1, textAlign: 'center', fontSize: 10 },
  cell: { flex: 1, aspectRatio: 1, maxHeight: 40, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bit: { fontSize: 15, fontWeight: '700' },
  byteLabel: { width: 44, alignItems: 'flex-end' },
  byteDec: { fontSize: 14, fontWeight: '600' },
  byteHex: { fontSize: 11 },
});
